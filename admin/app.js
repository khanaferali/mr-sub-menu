export {};
const $ = id => document.getElementById(id);
let catalog, revision, selected, dirty = false, editing, images = [];
// Replace this adapter with an authenticated online API when hosting admin later.
const api = {
 async load() { const res = await fetch('/api/catalog'); if(!res.ok) throw Error('Could not load the menu.'); return res.json(); },
 async save(catalog, revision) { const res = await fetch('/api/catalog',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({catalog,revision})});const data=await res.json();if(!res.ok)throw Error(data.error);return data; }
};
function el(tag,text,cls) { const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node; }
function button(text,action,cls) {const node=el('button',text,cls);node.type='button';node.onclick=action;return node;}
function setStatus(text){$('status').textContent=text;}
function changed(){dirty=true;$('save').disabled=false;setStatus('Unsaved changes — click Save menu when ready.');render();}
function ordered(rows){return [...rows].sort((a,b)=>a.order-b.order);}
function move(rows,row,offset){const list=ordered(rows),i=list.indexOf(row),j=i+offset;if(j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];list.forEach((r,n)=>r.order=n);changed();}
function render(){
 $('categories').replaceChildren();
 for(const category of ordered(catalog.categories)){
  const node=el('div',undefined,'category'+(selected===category.id?' selected':''));
  node.append(button(category.name+(category.hidden?' · Hidden':''),()=>{selected=category.id;render();}),button('↑',()=>move(catalog.categories,category,-1),'move'),button('↓',()=>move(catalog.categories,category,1),'move'));
  node.children[1].setAttribute('aria-label','Move '+category.name+' up');node.children[2].setAttribute('aria-label','Move '+category.name+' down');$('categories').append(node);
 }
 const category=catalog.categories.find(c=>c.id===selected);$('category-title').textContent=category?.name||'Add your first category';$('edit-category').disabled=!category;$('add-item').disabled=!category;
 const query=$('search').value.toLocaleLowerCase();const rows=ordered(catalog.items.filter(i=>i.categoryId===selected));$('items').replaceChildren();
 for(const item of rows.filter(i=>(i.name+' '+(i.nameAr||'')+' '+i.description).toLocaleLowerCase().includes(query))){
  const row=el('article',undefined,'item'),copy=el('div',undefined,'item-copy');copy.append(el('h3',item.name),el('p',item.description||'No description yet.'));
  if(item.halfPortion)copy.append(el('p','Half portion: $'+(item.halfPrice/100).toFixed(2)));
  if(item.hidden)copy.append(el('span','Hidden from menu','badge'));
  if(item.image){const img=el('img');img.src=item.image;img.alt='';row.append(img);}
  row.append(copy,el('span','$'+(item.price/100).toFixed(2),'price'),button('Edit',()=>openEditor('item',item)),button('↑',()=>move(rows,item,-1),'move'),button('↓',()=>move(rows,item,1),'move'));
  row.children[row.children.length-2].setAttribute('aria-label','Move '+item.name+' up');row.lastChild.setAttribute('aria-label','Move '+item.name+' down');$('items').append(row);
 }
 if(!$('items').children.length)$('items').append(el('p',query?'No matching items.':'No items yet. Add your first item.'));
}
function field(title,name,value,type='text') {const label=el('label',title),input=el(type==='textarea'?'textarea':'input');input.name=name;if(type!=='textarea')input.type=type;input.value=value??'';label.append(input);$('fields').append(label);return input;}
function openEditor(type,row){
 editing={type,row};$('fields').replaceChildren();$('editor-title').textContent=(row?'Edit ':'Add ')+(type==='item'?'item':'category');$('delete').hidden=!row;
 const name=field('Name','name',row?.name);name.required=true;name.maxLength=200;
 if(type==='item'){
  field('Arabic name (optional)','nameAr',row?.nameAr).maxLength=200;
  const description=field('Customer description — fillings, toppings, sauces and sides','description',row?.description,'textarea');description.maxLength=5000;
  const price=field('Price in USD','price',row?(row.price/100).toFixed(2):'','number');price.min='0';price.max='100000';price.step='.01';price.required=true;
  const halfLabel=el('label',undefined,'checkbox'),halfEnabled=el('input');halfEnabled.type='checkbox';halfEnabled.name='halfPortion';halfEnabled.checked=row?.halfPortion??(!row&&['salads','pasta'].includes(selected));halfLabel.append(halfEnabled,document.createTextNode('Half portion available'));$('fields').append(halfLabel);
  const halfPrice=field('Half portion price in USD','halfPrice',row?.halfPrice!=null?(row.halfPrice/100).toFixed(2):(price.value?((Math.round(Math.round(Number(price.value)*100)/2)+50)/100).toFixed(2):''),'number');halfPrice.min='0';halfPrice.max='100000';halfPrice.step='.01';
  const suggested=button('Use half the full price + $0.50',()=>{if(price.value)halfPrice.value=((Math.round(Math.round(Number(price.value)*100)/2)+50)/100).toFixed(2);});$('fields').append(suggested);
  const toggleHalf=()=>{halfPrice.disabled=!halfEnabled.checked;halfPrice.required=halfEnabled.checked;halfPrice.parentElement.hidden=!halfEnabled.checked;suggested.hidden=!halfEnabled.checked;};halfEnabled.addEventListener('change',toggleHalf);toggleHalf();
  const label=el('label','Category'),select=el('select');select.name='categoryId';for(const c of ordered(catalog.categories)){const option=el('option',c.name);option.value=c.id;select.append(option);}select.value=row?.categoryId||selected;label.append(select);$('fields').append(label);
  const imageLabel=el('label','Photo'),image=el('select');image.name='image';const none=el('option','No photo');none.value='';image.append(none);for(const src of new Set([...images,...(row?.image?[row.image]:[])])){const option=el('option',src.split('/').pop());option.value=src;image.append(option);}image.value=row?.image||'';imageLabel.append(image);$('fields').append(imageLabel);
  $('fields').append(el('p','Photos are selected from the project’s public/images folder.','hint'));
 }
 const hiddenLabel=el('label',undefined,'checkbox'),hidden=el('input');hidden.type='checkbox';hidden.name='hidden';hidden.checked=row?.hidden||false;hiddenLabel.append(hidden,document.createTextNode('Hide from the public menu'));$('fields').append(hiddenLabel);
 $('editor').showModal();name.focus();
}
$('edit-form').onsubmit=event=>{
 event.preventDefault();const data=new FormData(event.currentTarget);const name=String(data.get('name')).trim();if(!name)return;
 const {type,row}=editing;const list=type==='item'?catalog.items:catalog.categories;
 const value={...row,id:row?.id||type+'-'+crypto.randomUUID(),name,hidden:data.has('hidden'),order:row?.order??Math.max(-1,...list.map(r=>r.order))+1};
 if(type==='item')Object.assign(value,{nameAr:String(data.get('nameAr')).trim(),description:String(data.get('description')).trim(),price:Math.round(Number(data.get('price'))*100),halfPortion:data.has('halfPortion'),halfPrice:data.has('halfPortion')?Math.round(Number(data.get('halfPrice'))*100):null,categoryId:String(data.get('categoryId')),image:String(data.get('image'))||null});
 if(row)list[list.indexOf(row)]=value;else list.push(value);if(type==='category')selected=value.id;
 $('editor').close();changed();
};
$('delete').onclick=()=>{const {type,row}=editing;if(type==='category'&&catalog.items.some(i=>i.categoryId===row.id)){alert('Move or delete the items in this category first.');return;}if(!confirm('Delete '+row.name+' from your draft?'))return;const key=type==='item'?'items':'categories';catalog[key]=catalog[key].filter(r=>r.id!==row.id);if(type==='category')selected=catalog.categories[0]?.id;$('editor').close();changed();};
$('close').onclick=()=>$('editor').close();$('search').oninput=render;
$('add-category').onclick=()=>openEditor('category');$('edit-category').onclick=()=>openEditor('category',catalog.categories.find(c=>c.id===selected));$('add-item').onclick=()=>openEditor('item');
async function load(){try{const result=await api.load();catalog=result.catalog;revision=result.revision;selected=catalog.categories.some(c=>c.id===selected)?selected:ordered(catalog.categories)[0]?.id;dirty=false;$('save').disabled=true;render();setStatus('Menu loaded. All changes stay local to this project.');}catch(error){setStatus(error.message);}}
$('reload').onclick=()=>{if(!dirty||confirm('Discard your unsaved changes and reload?'))load();};
$('save').onclick=async()=>{const controls=[...document.querySelectorAll('button,input')];const disabled=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);setStatus('Saving…');try{const result=await api.save(catalog,revision);revision=result.revision;dirty=false;setStatus('Saved to the project. Backup created. Refresh the local menu to see your changes.');}catch(error){setStatus(error.message);}finally{controls.forEach((c,i)=>c.disabled=disabled[i]);$('save').disabled=!dirty;}};
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();}});
try{const response=await fetch('/api/images');if(response.ok)images=await response.json();}catch{}
await load();
