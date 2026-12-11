"""Arma presentacion_TP3.html: CSS base + CSS propio + diapositivas + datos + JS.
Uso: python3 build.py  (necesita datos.json, generado por gen_datos.py)"""
import json
css = open('fonts.css').read() + open('base.css').read() + open('extra.css').read()
datos = open('datos.json').read()
js = open('chrome.js').read().replace('/*__DATOS__*/null', datos) + open('init.js').read()
pie = '''<div id="bar"></div>
<div id="pie"><span>TP3 · PDI · Grupo 8</span><span id="num"></span></div>
<div id="reloj" title="T: iniciar/pausar · R: reiniciar">00:00 / 15:00</div>
<div id="navs"><button id="ant" aria-label="Anterior">‹</button><button id="sig" aria-label="Siguiente">›</button></div>
<div id="indice"><div class="kicker">Índice</div><h2 style="margin-bottom:0">Ir a…</h2><ol id="indiceLista"></ol></div>
</div>
<div id="notas"><div class="t" id="notasTit"></div><div id="notasTxt"></div></div>
<div id="aviso"></div>'''
html = f'''<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TP3 PDI · Grupo 8 · Detección de carril</title>
<style>
{css}
</style>
</head>
<body>
<div id="deck">
{open('body.html').read()}
{pie}
<script>
{js}
</script>
</body>
</html>'''
open('presentacion_TP3.html', 'w').write(html)
print('ok', round(len(html) / 1e6, 2), 'MB')
