"""Monta site/index.html e site/app.js a partir de src/. Uso: python3 scripts/build.py"""
import base64, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = lambda f: open(os.path.join(R, 'src', f), encoding='utf-8').read()
art = 'data:image/svg+xml;base64,' + base64.b64encode(open(os.path.join(R, 'src', 'art.svg'), 'rb').read()).decode()
html = f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Frota BH</title>
<meta name="description" content="Frota de ônibus de Belo Horizonte: busca por prefixo, linhas, mapa ao vivo e comunidade de fotos, com dados abertos da PBH.">
<link rel="preconnect" href="https://tiles.openfreemap.org" crossorigin><link rel="preconnect" href="https://xziddthmyqflbajoidgb.supabase.co" crossorigin><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="vendor/maplibre-gl.css">
<style>
{src('styles.css')}
{src('extra.css')}
</style>
</head>
<body>
{src('body.html').replace('__ART__', art)}
<script src="debug.js"></script>
<script src="vendor/maplibre-gl.js"></script>
<script src="vendor/supabase.js"></script>
<script src="config.js"></script>
<script src="supa.js"></script>
<script src="app.js"></script>
</body>
</html>'''
open(os.path.join(R, 'site', 'index.html'), 'w', encoding='utf-8').write(html)
open(os.path.join(R, 'site', 'app.js'), 'w', encoding='utf-8').write(src('app.js').replace('__ART__', art))
open(os.path.join(R, 'site', 'debug.js'), 'w', encoding='utf-8').write(src('debug.js'))
open(os.path.join(R, 'site', 'supa.js'), 'w', encoding='utf-8').write(src('supa.js'))
import shutil, glob
os.makedirs(os.path.join(R, 'site', 'data'), exist_ok=True)
for f in glob.glob(os.path.join(R, 'site', 'data', '*.json')): os.remove(f)
for c in ('fleet', 'lines', 'stops', 'live'):
    for f in glob.glob(os.path.join(R, 'data', c + '_*.json')): shutil.copy(f, os.path.join(R, 'site', 'data'))
print('site/ montado')
