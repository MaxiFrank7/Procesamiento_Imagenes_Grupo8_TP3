"""Pipeline de problema.py, partido en funciones para poder barrer parámetros.
Misma lógica y mismos valores que el script del grupo (cada bloque cita su línea)."""
import cv2, numpy as np

K_BLUR = 5
CANNY = (50, 150)
ROI = np.array([[(60, 540), (430, 330), (540, 330), (930, 540)]], dtype=np.int32)
HOUGH = dict(rho=2, theta=np.pi / 180, th=50, minlen=40, gap=100)
M_MIN, M_MAX = 0.4, 2.0
Y_SUP = 340


def leer(video):
    cap, fr = cv2.VideoCapture(video), []
    while True:
        r, f = cap.read()
        if not r:
            break
        fr.append(f)
    return fr


def mascara(h=540, w=960):
    m = np.zeros((h, w), np.uint8)
    cv2.fillPoly(m, ROI, 255)
    return m


def bordes(frame, k_blur=K_BLUR, canny=CANNY):
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    blur = cv2.GaussianBlur(gray, (k_blur, k_blur), 0)
    return gray, blur, cv2.Canny(blur, *canny)


def hough(edges_roi, th=50, minlen=40, gap=100, width=960):
    l = cv2.HoughLinesP(edges_roi, HOUGH['rho'], HOUGH['theta'], th, np.array([]), minLineLength=minlen, maxLineGap=gap)
    izq, der, desc = [], [], []
    if l is not None:
        for x1, y1, x2, y2 in l.reshape(-1, 4):
            x1, y1, x2, y2 = int(x1), int(y1), int(x2), int(y2)
            if x1 == x2:
                desc.append([0, 0, 0, x1, y1, x2, y2]); continue
            m = (y2 - y1) / (x2 - x1); b = y1 - m * x1; L = float(np.hypot(x2 - x1, y2 - y1))
            if (-M_MAX < m < -M_MIN) and max(x1, x2) < width / 2: izq.append([m, b, L, x1, y1, x2, y2])
            elif (M_MIN < m < M_MAX) and min(x1, x2) > width / 2: der.append([m, b, L, x1, y1, x2, y2])
            else: desc.append([m, b, L, x1, y1, x2, y2])
    return izq, der, desc


def recta(lado, pesado=True, h=540):
    """Devuelve (m, b, x_inf, x_sup) o None."""
    if not lado: return None
    a = np.array(lado)
    w = a[:, 2] if pesado else np.ones(len(a))
    m = np.sum(a[:, 0] * w) / np.sum(w); b = np.sum(a[:, 1] * w) / np.sum(w)
    return m, b, int((h - b) / m), int((Y_SUP - b) / m)


def dibujar(frame, rs, h=540):
    out = frame.copy()
    for r in rs:
        if r: cv2.line(out, (r[2], h), (r[3], Y_SUP), (255, 0, 0), 8)
    return out


def saltos(rs_por_frame, umbral=25):
    """Saltos de más de `umbral` px entre frames consecutivos, en x_inf o x_sup de cualquier lado."""
    n = 0
    for a, b in zip(rs_por_frame, rs_por_frame[1:]):
        for i in (0, 1):
            if a[i] and b[i] and (abs(a[i][2] - b[i][2]) > umbral or abs(a[i][3] - b[i][3]) > umbral):
                n += 1; break
    return n
