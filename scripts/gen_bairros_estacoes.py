"""Gera site/bairros.json e site/estacoes.json a partir dos CSV da PBH (Bairro Popular e Estação de ônibus).
Uso: python3 scripts/gen_bairros_estacoes.py bairro_popular.csv estacao_de_onibus.csv
Coordenadas de origem: UTM 23S (SIRGAS 2000)."""
import csv, json, math, os, re, sys
csv.field_size_limit(10**9)
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def utm2ll(E, N, zone=23):
    a = 6378137; f = 1/298.257222101; e2 = f*(2-f); k0 = .9996
    x = E-500000; y = N-10000000; ep2 = e2/(1-e2); M = y/k0
    mu = M/(a*(1-e2/4-3*e2*e2/64-5*e2**3/256)); e1 = (1-math.sqrt(1-e2))/(1+math.sqrt(1-e2))
    p = mu+(3*e1/2-27*e1**3/32)*math.sin(2*mu)+(21*e1*e1/16-55*e1**4/32)*math.sin(4*mu)+(151*e1**3/96)*math.sin(6*mu)
    C = ep2*math.cos(p)**2; T = math.tan(p)**2; Nr = a/math.sqrt(1-e2*math.sin(p)**2); Rr = a*(1-e2)/(1-e2*math.sin(p)**2)**1.5; D = x/(Nr*k0)
    lat = p-(Nr*math.tan(p)/Rr)*(D*D/2-(5+3*T+10*C-4*C*C-9*ep2)*D**4/24+(61+90*T+298*C+45*T*T-252*ep2-3*C*C)*D**6/720)
    lon = (D-(1+2*T+C)*D**3/6+(5-2*C+28*T-3*C*C+8*ep2+24*T*T)*D**5/120)/math.cos(p)
    return round((zone*6-183)+math.degrees(lon), 5), round(math.degrees(lat), 5)

def ring(txt):
    pts = [tuple(map(float, p.split())) for p in txt.split(',')]
    out = []; last = None
    for E, N in pts:
        if last and math.hypot(E-last[0], N-last[1]) < 10: continue
        out.append(utm2ll(E, N)); last = (E, N)
    if out[0] != out[-1]: out.append(out[0])
    return out if len(out) >= 4 else None

def polys(wkt):
    res = []
    body = wkt[wkt.index('(')+1:wkt.rindex(')')].strip()
    if wkt.strip().upper().startswith('POLYGON'): body = '(' + body + ')'
    body = body.strip()[2:-2]  # tira os "((" e "))" das pontas
    for poly in re.split(r'\)\)\s*,\s*\(\(', body):
        rings = [r for r in (ring(x) for x in re.split(r'\)\s*,\s*\(', poly)) if r]
        if rings: res.append(rings)
    return res

def bairros(path):
    feats = []
    for r in csv.DictReader(open(path, encoding='utf-8-sig')):
        ps = polys(r['GEOMETRIA'])
        if not ps: continue
        xs = [c[0] for p in ps for c in p[0]]; ys = [c[1] for p in ps for c in p[0]]
        feats.append({'type': 'Feature', 'properties': {'nome': r['NOME'].strip(), 'codigo': r.get('CODIGO', ''), 'bbox': [min(xs), min(ys), max(xs), max(ys)]},
                      'geometry': {'type': 'MultiPolygon', 'coordinates': ps}})
    return {'type': 'FeatureCollection', 'source': 'PBH Dados Abertos · Bairro Popular (CC BY)', 'features': feats}

def estacoes(path):
    out = []
    for r in csv.DictReader(open(path, encoding='utf-8-sig')):
        m = re.search(r'POINT\s*\(([\d.]+)\s+([\d.]+)\)', r['GEOMETRIA'])
        if not m: continue
        lon, lat = utm2ll(float(m.group(1)), float(m.group(2)))
        out.append({'nome': r['NOME'].strip(), 'tipo': r['TIPO'].strip(), 'corredor': r['CORREDOR_MOVE'].strip(), 'sistema': r['SISTEMA_TRONCAL'].strip(),
                    'metro': r['INTEGRACAO_FISICA_METRO'].strip() == 'SIM', 'situacao': r['SITUACAO'].strip(), 'lon': lon, 'lat': lat})
    return {'source': 'PBH Dados Abertos · Estação de ônibus (CC BY)', 'estacoes': out}

if __name__ == '__main__':
    b = bairros(sys.argv[1]); e = estacoes(sys.argv[2])
    json.dump(b, open(os.path.join(R, 'site', 'bairros.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    json.dump(e, open(os.path.join(R, 'site', 'estacoes.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(b['features']), 'bairros;', len(e['estacoes']), 'estações')
