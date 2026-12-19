"""Importa um extrato OpenStreetMap (.osm ou .osm.pbf) para a base local.
Uso: python importar_osm.py "D:\\Downloads\\joinville.osm.pbf"
O arquivo de origem deve cobrir Joinville; bbox é apenas filtro aproximado, não limite municipal.
"""
import json
import re
import sys
import tempfile
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'dados' / 'osm_empresas.json'
# Caixa geográfica aproximada de Joinville; não representa limite administrativo.
BBOX = (-49.35, -26.55, -48.55, -26.05)  # oeste, sul, leste, norte

def inside(lon, lat):
    return BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]

def classify(tags):
    name = tags.get('name', '')
    amenity = tags.get('amenity', '')
    shop = tags.get('shop', '')
    cuisine = tags.get('cuisine', '')
    if amenity == 'restaurant' and ('pizza' in cuisine.lower() or re.search(r'\bpizzaria\b|\bpizza\b', name, re.I)):
        return 'Pizzarias'
    if amenity == 'restaurant': return 'Restaurantes'
    if amenity in ('bar', 'pub'): return 'Bares e barzinhos'
    if amenity == 'fast_food': return 'Lanchonetes'
    if shop == 'bakery': return 'Panificadoras'
    if amenity == 'cafe': return 'Cafeterias'
    if tags.get('leisure') == 'fitness_centre': return 'Academias'
    if shop == 'hairdresser': return 'Salões de beleza'
    if amenity in ('clinic', 'doctors'): return 'Clínicas e consultórios'
    if shop: return 'Lojas em geral'
    return None

def make_record(typ, id_, tags):
    name = tags.get('name', '').strip()
    segment = classify(tags)
    if not name or not segment: return None
    address = ', '.join(filter(None, [tags.get('addr:street', ''), tags.get('addr:housenumber', '')]))
    return {'name': name[:120], 'segment': segment, 'source': 'osm', 'osmId': f'{typ}/{id_}',
            'phone': (tags.get('contact:phone') or tags.get('phone') or '')[:120],
            'website': (tags.get('contact:website') or tags.get('website') or '')[:300],
            'instagram': (tags.get('contact:instagram') or '')[:200], 'address': address[:240],
            'city': (tags.get('addr:city') or 'Joinville')[:100],
            'neighborhood': (tags.get('addr:suburb') or tags.get('addr:neighbourhood') or '')[:120]}

def import_pbf(path):
    try: import osmium
    except ImportError:
        sys.exit('Para arquivos PBF, instale primeiro: python -m pip install osmium')
    class Handler(osmium.SimpleHandler):
        def __init__(self): super().__init__(); self.records = {}
        def _add(self, obj, typ, location):
            if not location or not location.valid(): return
            if not inside(location.lon, location.lat): return
            row = make_record(typ, obj.id, dict(obj.tags))
            if row: self.records[row['osmId']] = row
        def node(self, n): self._add(n, 'node', n.location)
        def way(self, w):
            for node in w.nodes:
                if node.location.valid():
                    self._add(w, 'way', node.location); break
        # Relações são ignoradas nesta primeira versão: centroide não disponível sem geometria.
    handler = Handler()
    handler.apply_file(str(path), locations=True)
    return list(handler.records.values())

def import_xml(path):
    import xml.etree.ElementTree as ET
    records = {}
    # Nodes: latitude/longitude no próprio elemento. Ways exigem referências aos nodes.
    coords = {}
    for event, node in ET.iterparse(path, events=('end',)):
        if node.tag == 'node':
            try:
                lat, lon = float(node.attrib['lat']), float(node.attrib['lon'])
                if inside(lon, lat):
                    coords[node.attrib['id']] = (lon, lat)
                    tags = {t.attrib['k']: t.attrib['v'] for t in node.findall('tag')}
                    row = make_record('node', node.attrib['id'], tags)
                    if row: records[row['osmId']] = row
            except (KeyError, ValueError): pass
            node.clear()
        elif node.tag == 'way':
            tags = {t.attrib['k']: t.attrib['v'] for t in node.findall('tag')}
            if any(ref.attrib.get('ref') in coords for ref in node.findall('nd')):
                row = make_record('way', node.attrib.get('id', ''), tags)
                if row: records[row['osmId']] = row
            node.clear()
    return list(records.values())

def main():
    if len(sys.argv) != 2: sys.exit('Uso: python importar_osm.py caminho_do_arquivo.osm.pbf')
    path = Path(sys.argv[1])
    if not path.is_file(): sys.exit(f'Arquivo não encontrado: {path}')
    print('Importando extrato OSM; arquivos regionais grandes podem demorar...')
    records = import_pbf(path) if path.name.lower().endswith('.pbf') else import_xml(path)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    fd, temp = tempfile.mkstemp(dir=OUT.parent, suffix='.tmp')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            json.dump(records, f, ensure_ascii=False)
        os.replace(temp, OUT)
    finally:
        if os.path.exists(temp): os.unlink(temp)
    print(f'{len(records)} estabelecimentos reais gravados em {OUT}')
    print('Fonte: OpenStreetMap, colaboradores OSM (ODbL). Confira os dados antes de contatar.')

if __name__ == '__main__': main()
