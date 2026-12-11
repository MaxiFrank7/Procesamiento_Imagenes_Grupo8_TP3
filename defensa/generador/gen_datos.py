"""Calcula todo lo que usa la presentación del TP3 y lo deja en datos.json.
Usa pipe.py (misma lógica que problema.py). Correr desde esta carpeta, con ruta_1.mp4 y ruta_2.mp4 al lado."""
import base64, json, time, itertools
import cv2, numpy as np
from pipe import *

M = mascara()
STEP = 5  # un frame de cada 5 para el recorrido


def uri(img, fmt='jpg', q=80, size=None):
    if size: img = cv2.resize(img, size, interpolation=cv2.INTER_AREA)
    ok, b = cv2.imencode('.' + fmt, img, [cv2.IMWRITE_JPEG_QUALITY, q] if fmt == 'jpg' else [cv2.IMWRITE_PNG_COMPRESSION, 9])
    return f"data:image/{'jpeg' if fmt == 'jpg' else 'png'};base64," + base64.b64encode(b).decode()


def segs(lista):
    return [[s[3], s[4], s[5], s[6]] for s in lista]


def info_rectas(rs):
    return [[r[0] if False else round(r[0], 4), round(r[1], 1), r[2], r[3]] if r else None for r in rs]


def corrida(edges, th, ml, gap, pes=True):
    rs, amb = [], 0
    for e in edges:
        i, d, _ = hough(e, th, ml, gap); r = [recta(i, pes), recta(d, pes)]
        rs.append(r); amb += (r[0] is not None and r[1] is not None)
    return rs, 100 * amb / len(edges)


def rgb_hough(frame, izq, der, desc):
    f = frame.copy()  # BGR: amarillo (0,255,255), verde (0,255,0), rojo (0,0,255) como en problema.py (que dibuja en RGB)
    for lista, col in ((desc, (0, 255, 255)), (izq, (0, 255, 0)), (der, (0, 0, 255))):
        for s in lista: cv2.line(f, (s[3], s[4]), (s[5], s[6]), col, 2)
    return f


D = {'videos': {}}
T0 = time.time()
for v in ['ruta_1', 'ruta_2']:
    fr = leer(v + '.mp4'); n = len(fr)
    E = [bordes(f)[2] for f in fr]
    ER = [cv2.bitwise_and(e, e, mask=M) for e in E]
    EM = [bordes(cv2.bitwise_and(f, f, mask=M))[2] for f in fr]
    out = {'n': n, 'fps': 25, 'w': 960, 'h': 540}

    # ---------- frame 100: etapas ----------
    k = 100
    gray, blur, can = bordes(fr[k])
    i, d, x = hough(ER[k])
    rs = [recta(i), recta(d)]
    res = dibujar(fr[k], rs)
    out['etapas'] = {
        'orig': uri(fr[k], 'jpg', 85), 'blur': uri(blur, 'jpg', 85), 'canny': uri(can, 'png'), 'mask': uri(M, 'png'),
        'roi': uri(ER[k], 'png'), 'hough': uri(rgb_hough(fr[k], i, d, x), 'jpg', 85), 'res': uri(res, 'jpg', 85),
        'cuentas': {'canny': int(np.count_nonzero(can)), 'roi_px': int(np.count_nonzero(M)), 'roi_pct': round(100 * np.count_nonzero(M) / M.size, 1),
                    'bordes_roi': int(np.count_nonzero(ER[k])), 'izq': len(i), 'der': len(d), 'desc': len(x)}}
    out['seg100'] = {'izq': [[round(s[0], 3), round(s[1], 1), round(s[2], 1)] + s[3:] for s in i],
                     'der': [[round(s[0], 3), round(s[1], 1), round(s[2], 1)] + s[3:] for s in d], 'desc': x, 'rectas': info_rectas(rs)}

    # ---------- recorrido: un frame de cada STEP ----------
    ids = list(range(0, n, STEP)); sc = {'k': ids, 'img': [], 'izq': [], 'der': [], 'rect': []}
    rs_all = []
    desc_total = 0; seg_ms = []
    for kk in range(n):
        i, d, x = hough(ER[kk]); r = [recta(i), recta(d)]; rs_all.append(r); desc_total += len(x); seg_ms.append([s[0] for s in i + d])
        if kk % STEP == 0:
            sc['img'].append(uri(fr[kk], 'jpg', 70, (640, 360))); sc['izq'].append(segs(i)); sc['der'].append(segs(d))
            sc['rect'].append([[r[0][2], r[0][3]] if r[0] else None, [r[1][2], r[1][3]] if r[1] else None])
    out['scrub'] = sc
    out['desc_total'] = desc_total
    # punto de fuga: cruce de las dos rectas promediadas, en cada frame
    ys = [(r[1][1] - r[0][1]) / (r[0][0] - r[1][0]) * r[0][0] + r[0][1] for r in rs_all if r[0] and r[1]]
    out['fuga_y_mediana'] = round(float(np.median(ys)), 1)
    # histograma de pendientes (todos los segmentos de todos los frames, parámetros finales)
    ms = np.array([m for l in seg_ms for m in l])
    out['pend'] = {'izq': [round(float(m), 3) for m in ms if m < 0][:0]}  # se arma abajo con todos incl. descartados

    # histograma incluyendo descartados: se vuelve a correr Hough sin filtrar por pendiente
    todas = []
    for e in ER:
        l = cv2.HoughLinesP(e, 2, np.pi / 180, 50, np.array([]), minLineLength=40, maxLineGap=100)
        if l is not None:
            for x1, y1, x2, y2 in l.reshape(-1, 4):
                if x1 != x2: todas.append(((y2 - y1) / (x2 - x1), (x1 + x2) / 2))
    todas = np.array(todas)
    bins = np.arange(-3, 3.01, 0.1)
    h, _ = np.histogram(todas[:, 0], bins)
    out['pend'] = {'bins': [round(float(b), 2) for b in bins], 'cuentas': h.tolist(), 'total': int(len(todas)),
                   'izq_med': round(float(np.median([m for m, _ in todas if m < 0])), 3), 'der_med': round(float(np.median([m for m, _ in todas if m > 0])), 3)}

    # ---------- simple vs pesado (20, 20, 100) y final ----------
    rsS, pS = corrida(ER, 20, 20, 100, False)
    rsP, pP = corrida(ER, 20, 20, 100, True)
    rsF, pF = corrida(ER, 50, 40, 100, True)
    xs = lambda rs, lado: [r[lado][2] if r[lado] else None for r in rs]
    out['prom'] = {'simple': {'izq': xs(rsS, 0), 'der': xs(rsS, 1), 'saltos': saltos(rsS)}, 'pesado': {'izq': xs(rsP, 0), 'der': xs(rsP, 1), 'saltos': saltos(rsP)},
                   'final': {'saltos': saltos(rsF), 'pct': pF}}

    # ---------- ROI: tres variantes ----------
    rsSin, pSin = corrida(E, 50, 40, 100); rsAnt, pAnt = corrida(EM, 50, 40, 100)
    rsDes = rsF

    def dev(a, b):  # diferencia máxima de columna entre dos corridas en el mismo frame
        t = 0
        for i in (0, 1):
            if a[i] is None or b[i] is None: return 400
            t = max(t, abs(a[i][2] - b[i][2]), abs(a[i][3] - b[i][3]))
        return t
    peor = max(range(n), key=lambda kk: dev(rsSin[kk], rsDes[kk]) + dev(rsAnt[kk], rsDes[kk]))
    roi = {'pct': {'sin': round(pSin, 1), 'antes': round(pAnt, 1), 'despues': round(pF, 1)},
           'saltos': {'sin': saltos(rsSin), 'antes': saltos(rsAnt), 'despues': saltos(rsF)}, 'frames': {}}
    for nombre, kk in (('f100', 100), ('peor', peor)):
        base = {'k': kk}
        for var, ed, rr in (('sin', E, rsSin), ('antes', EM, rsAnt), ('despues', ER, rsDes)):
            base[var] = {'bordes': uri(ed[kk], 'png', size=(640, 360)), 'res': uri(dibujar(fr[kk], rr[kk]), 'jpg', 80, (640, 360)),
                         'lados': [bool(rr[kk][0]), bool(rr[kk][1])], 'desv': (None if dev(rr[kk], rsDes[kk]) == 400 else int(dev(rr[kk], rsDes[kk])))}
        roi['frames'][nombre] = base
    out['roi'] = roi

    # ---------- explorador: 3 x 3 x 5 ----------
    grid = {}
    for th, ml, gap in itertools.product([20, 30, 50], [20, 30, 40], [10, 20, 50, 100, 150]):
        rr, p = corrida(ER, th, ml, gap); grid[f'{th}-{ml}-{gap}'] = {'pct': round(p, 1), 'saltos': saltos(rr), 'rs': rr}
    # frames para mostrar: el primero donde gap=10 falla, el 100, y uno más
    f10 = grid['50-40-10']['rs']; falla = [kk for kk in range(n) if not (f10[kk][0] and f10[kk][1])]
    rep = sorted(set([4 if v == 'ruta_1' else falla[0], 100, falla[len(falla) // 2], 190 if v == 'ruta_1' else 560]))
    ex = {'rep': rep, 'img': [uri(fr[kk], 'jpg', 78, (640, 360)) for kk in rep], 'celdas': {}}
    for key, g in grid.items():
        th, ml, gap = map(int, key.split('-'))
        porframe = []
        for kk in rep:
            i, d, x = hough(ER[kk], th, ml, gap)
            porframe.append({'izq': segs(i), 'der': segs(d), 'desc': segs(x),
                             'r': [[g['rs'][kk][j][2], g['rs'][kk][j][3]] if g['rs'][kk][j] else None for j in (0, 1)]})
        ex['celdas'][key] = {'pct': g['pct'], 'saltos': g['saltos'], 'f': porframe}
    out['expl'] = ex
    out['falla_gap10'] = len(falla)

    # ---------- robustez: se cambia el video, no el código ----------
    def alterar(nombre, fn):
        e2 = [cv2.bitwise_and(bordes(fn(f))[2], bordes(fn(f))[2], mask=M) for f in fr]
        rr, p = corrida(e2, 50, 40, 100)
        dif = [max(abs(a[0][2] - b[0][2]), abs(a[1][2] - b[1][2])) for a, b in zip(rr, rsF) if a[0] and a[1]]
        return {'nombre': nombre, 'pct': round(p, 1), 'saltos': saltos(rr), 'desvio_med': round(float(np.median(dif)), 1) if dif else None,
                'desvio_max': int(max(dif)) if dif else None}
    rng = np.random.default_rng(0)
    rob = [alterar('Video original', lambda f: f),
           alterar('Brillo al 35 %', lambda f: cv2.convertScaleAbs(f, alpha=0.35)),
           alterar('Brillo al 20 %', lambda f: cv2.convertScaleAbs(f, alpha=0.20)),
           alterar('Ruido gaussiano σ=25', lambda f: np.clip(f.astype(np.int16) + rng.normal(0, 25, f.shape).astype(np.int16), 0, 255).astype(np.uint8)),
           alterar('Cámara corrida 40 px a la derecha', lambda f: cv2.warpAffine(f, np.float32([[1, 0, 40], [0, 1, 0]]), (960, 540))),
           alterar('Cámara corrida 40 px hacia arriba', lambda f: cv2.warpAffine(f, np.float32([[1, 0, 0], [0, 1, -40]]), (960, 540)))]
    out['robustez'] = rob

    # ---------- tiempo por frame, pipeline completo sin ventanas ----------
    t = time.time()
    for f in fr[:150]:
        _, _, e = bordes(f); er = cv2.bitwise_and(e, e, mask=M); i, d, _ = hough(er); dibujar(f, [recta(i), recta(d)])
    out['ms_frame'] = round((time.time() - t) / 150 * 1000, 1)
    D['videos'][v] = out
    print(v, 'listo', round(time.time() - T0), 's', 'peor', peor, 'fuga', out['fuga_y_mediana'], 'desc_total', desc_total, 'ms', out['ms_frame'])

json.dump(D, open('datos.json', 'w'), separators=(',', ':'))
import os; print('datos.json', round(os.path.getsize('datos.json') / 1e6, 2), 'MB')
