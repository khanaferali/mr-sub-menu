"""One-time import of the owner-provided legacy menu HTML; does not run at build time."""
import re, json, html
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = (root.parent / 'tmp/menu-source.html').read_text(encoding='utf-8')
def clean(value):
    return ' '.join(html.unescape(re.sub(r'<[^>]*>', '', value)).split())
def slug(value):
    return re.sub(r'[^a-z0-9]+', '-', value.lower()).strip('-')
sections = re.split(r'<div class="card shadow mb-3[^>]*id="category_(\d+)"[^>]*>', source)[1:]
categories = []
items = []
names = {'Burgers platters':'Burger Platters','SALADS':'Salads','APPETIZERS':'Appetizers','Beverage':'Beverages','SAUCES':'Sauces','Add-on':'Add-ons'}
for i in range(0, len(sections), 2):
    source_id, body = sections[i:i+2]
    match = re.search(r'<h1[^>]*>(.*?)</h1>', body, re.S)
    if not match: continue
    original = clean(match.group(1))
    name = names.get(original, original)
    cid = slug(name)
    categories.append({'id':cid,'name':name,'order':len(categories),'sourceId':source_id})
    pattern = r'<span class="res_title".*?setCurrentItem\((\d+)\).*?>(.*?)</a>.*?class="res_description"[^>]*>(.*?)</span>.*?class="res_mimimum"[^>]*>(.*?)</span>'
    for iid, title, description, price in re.findall(pattern, body, re.S):
        raw_name = clean(title)
        parts = re.split(r'(?=[\u0600-\u06ff])', raw_name, maxsplit=1)
        english = parts[0].strip()
        arabic = parts[1].strip() if len(parts)>1 else ''
        items.append({'id':'item-'+iid,'categoryId':cid,'name':english.title() if english.isupper() else english,'nameAr':arabic,'description':clean(description),'price':round(float(clean(price).replace('$',''))*100),'image':None,'order':len(items)})
assert len(categories)==12, len(categories)
assert len(items)>100, len(items)
assert len({x['id'] for x in items})==len(items)
(root/'src/data').mkdir(parents=True,exist_ok=True)
(root/'src/data/catalog.json').write_text(json.dumps({'sourceUrl':'https://rest.thrubits.com/restaurant/mr-sub','importedOn':'2026-10-18','currency':'USD','categories':categories,'items':items},ensure_ascii=False,indent=2),encoding='utf-8')
missing=[x['name'] for x in items if not x['description']]
(root/'CONTENT-REVIEW.md').write_text('# Content review before public launch\n\nImported from the owner-supplied legacy menu on 2026-10-18. All prices and availability are historical and need owner approval.\n\n- Confirm all USD prices, portion sizes, item names, spelling, and availability.\n- Confirm dine-in and delivery currently match.\n- Confirm English/Arabic naming and ingredient descriptions; existing spelling is retained.\n- Supply food photos (optional), current contact details, opening hours, and final location before adding them publicly.\n- Confirm whether full bilingual interface/translations are required. No missing translations or dietary claims have been invented.\n- The supplied logo has been extracted without recoloring.\n\n## Items missing ingredient descriptions\n\n'+ '\n'.join('- '+x for x in missing)+'\n',encoding='utf-8')
print(f'Imported {len(items)} items in {len(categories)} categories; {len(missing)} missing descriptions flagged.')
