import os
import cv2
import numpy as np
import matplotlib.pyplot as plt

CAPTURAS = 'capturas'
os.makedirs(CAPTURAS, exist_ok=True)

# --- Parámetros (ajustados experimentando sobre ruta_1.mp4 y ruta_2.mp4) ---------
VIDEOS = ['ruta_1.mp4', 'ruta_2.mp4']
K_BLUR = 5                          # Tamaño del kernel del filtro pasabajos (Gaussiano)
CANNY_TH1, CANNY_TH2 = 50, 150      # Umbrales de Canny
ROI_VERTICES = np.array([[(60, 540), (430, 330), (540, 330), (930, 540)]], dtype=np.int32)   # Trapecio (x,y) que encierra el carril propio (frames de 960x540)
HOUGH_RHO = 2                       # Resolución de rho [px]
HOUGH_THETA = np.pi/180             # Resolución de theta [rad]
HOUGH_TH = 50                       # Umbral de votos
HOUGH_MIN_LEN = 40                  # Longitud mínima de un segmento [px]
HOUGH_MAX_GAP = 100                 # Distancia máxima entre puntos de un mismo segmento [px]
M_MIN, M_MAX = 0.4, 2.0             # Rango del módulo de la pendiente de un segmento de carril
Y_SUP = 340                         # Fila hasta donde se dibujan las líneas del carril
FRAME_REP = 100                     # Frame representativo: se muestran y guardan sus etapas
COLOR_LINEA = (255, 0, 0)           # Azul (BGR)
GROSOR_LINEA = 8

# Defininimos función para mostrar imágenes (la de la cátedra) + guardado de la captura
def imshow(img, new_fig=True, title=None, color_img=False, blocking=False, colorbar=False, ticks=False, archivo=None):
    if new_fig:
        plt.figure()
    if color_img:
        plt.imshow(img)
    else:
        plt.imshow(img, cmap='gray')
    plt.title(title)
    if not ticks:
        plt.xticks([]), plt.yticks([])
    if colorbar:
        plt.colorbar()
    if archivo:
        plt.savefig(os.path.join(CAPTURAS, archivo), dpi=150, bbox_inches='tight')
    if new_fig:
        plt.show(block=blocking)

print('=============== Parámetros ===============')
print(f'Gaussian Blur: {K_BLUR}x{K_BLUR}  /  Canny: U1={CANNY_TH1} | U2={CANNY_TH2}')
print(f'ROI (x,y): {ROI_VERTICES[0].tolist()}')
print(f'HoughLinesP: rho={HOUGH_RHO} | theta=pi/180 | threshold={HOUGH_TH} | minLineLength={HOUGH_MIN_LEN} | maxLineGap={HOUGH_MAX_GAP}')
print(f'Pendiente: {M_MIN} < |m| < {M_MAX}  /  Líneas dibujadas hasta la fila {Y_SUP}  /  Frame representativo: {FRAME_REP}')

for video in VIDEOS:
    nombre = video.split('.')[0]
    print(f'\n=============== {video} ===============')

    # --- Leer y grabar un video ------------------------------------------------
    cap = cv2.VideoCapture(video)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = int(cap.get(cv2.CAP_PROP_FPS))
    n_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    print(f'{video} --> Ancho={width} | Alto={height} | fps={fps} | Cant. frames = {n_frames}')

    # --- Máscara de la ROI (AYUDA 2) -------------------------------------------
    mask = np.zeros((height, width), dtype=np.uint8)
    cv2.fillPoly(mask, ROI_VERTICES, 255)

    out = cv2.VideoWriter(f'{nombre}_resultado.mp4', cv2.VideoWriter_fourcc(*'mp4v'), fps, (width,height))
    k = 0               # Frames procesados
    n_ambas = 0         # Frames con las dos líneas detectadas
    while (cap.isOpened()):
        ret, frame = cap.read()
        if ret==True:
            # --- Escala de grises + filtro pasabajos + Canny ---------------
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            f_blur = cv2.GaussianBlur(gray, ksize=(K_BLUR, K_BLUR), sigmaX=0)
            edges = cv2.Canny(f_blur, threshold1=CANNY_TH1, threshold2=CANNY_TH2)

            # --- Aplico la máscara de la ROI a los bordes ------------------
            edges_roi = cv2.bitwise_and(edges, edges, mask=mask)

            # --- Hough Lineas (Probabilistic) (AYUDA 1) --------------------
            lines_prob = cv2.HoughLinesP(edges_roi, HOUGH_RHO, HOUGH_THETA, HOUGH_TH, np.array([]), minLineLength=HOUGH_MIN_LEN, maxLineGap=HOUGH_MAX_GAP)

            # --- Separo los segmentos por pendiente: izquierda / derecha ---
            izq, der, desc = [], [], []     # Cada segmento: [pendiente, ordenada al origen, longitud, x1, y1, x2, y2]
            if lines_prob is not None:
                lines_prob = lines_prob.reshape(-1, 4)      # OpenCV 4 devuelve (N,1,4) y OpenCV 5 devuelve (N,4)
                for i in range(0, len(lines_prob)):
                    x1,y1,x2,y2 = lines_prob[i,:]
                    if x1 == x2:                            # Segmento vertical: no es una línea de carril
                        desc.append([0, 0, 0, x1, y1, x2, y2])
                        continue
                    m = (y2-y1) / (x2-x1)                   # Pendiente (el eje y crece hacia abajo)
                    b = y1 - m*x1                           # Ordenada al origen
                    L = np.sqrt((x2-x1)**2 + (y2-y1)**2)    # Longitud
                    if (-M_MAX < m < -M_MIN) and (max(x1,x2) < width/2):
                        izq.append([m, b, L, x1, y1, x2, y2])       # Línea izquierda: pendiente negativa, mitad izquierda
                    elif (M_MIN < m < M_MAX) and (min(x1,x2) > width/2):
                        der.append([m, b, L, x1, y1, x2, y2])       # Línea derecha: pendiente positiva, mitad derecha
                    else:
                        desc.append([m, b, L, x1, y1, x2, y2])

            # --- Una recta por lado: promedio pesado por la longitud -------
            frame_out = frame.copy()
            rectas = []
            for lado in [izq, der]:
                if len(lado) > 0:
                    lado = np.array(lado)
                    m = np.sum(lado[:,0]*lado[:,2]) / np.sum(lado[:,2])
                    b = np.sum(lado[:,1]*lado[:,2]) / np.sum(lado[:,2])
                    x_inf = int((height - b) / m)           # Punto de la recta en el borde inferior del frame
                    x_sup = int((Y_SUP - b) / m)            # Punto de la recta en la fila Y_SUP
                    cv2.line(frame_out, (x_inf,height), (x_sup,Y_SUP), COLOR_LINEA, GROSOR_LINEA)
                    rectas.append([m, b])
            if len(rectas) == 2:
                n_ambas += 1

            # --- Guardo las etapas del frame representativo ----------------
            if k == FRAME_REP:
                etapas = {"frame": frame.copy(), "f_blur": f_blur, "edges": edges, "edges_roi": edges_roi, "izq": izq, "der": der, "desc": desc, "rectas": rectas, "frame_out": frame_out.copy()}
            k += 1

            # --- Muestro por pantalla ------------
            cv2.imshow('Frame',frame_out)
            # ---------------------------------------------------------------
            out.write(frame_out)  # grabo frame --> IMPORTANTE: frame debe tener el mismo tamaño que se definio al crear out.
            if cv2.waitKey(25) & 0xFF == ord('q'):
                break
        else:
            break

    cap.release()
    out.release()
    cv2.destroyAllWindows()

    # --- Informo resultados del video --------------------------------------
    print(f'Frames procesados: {k}/{n_frames}')
    print(f'Frames con ambas líneas detectadas: {n_ambas} ({100*n_ambas/k:.1f} %)')
    print(f'Video generado: {nombre}_resultado.mp4')

    # --- Etapas del frame representativo -----------------------------------
    print(f'--- Etapas del frame {FRAME_REP} ---')
    print(f'Canny: {np.count_nonzero(etapas["edges"])} píxeles de borde')
    print(f'ROI: {np.count_nonzero(mask)} píxeles ({100*np.count_nonzero(mask)/mask.size:.1f} % del frame)')
    print(f'Bordes dentro de la ROI: {np.count_nonzero(etapas["edges_roi"])} píxeles')
    print(f'HoughLinesP: {len(etapas["izq"])+len(etapas["der"])+len(etapas["desc"])} segmentos --> izquierda: {len(etapas["izq"])} | derecha: {len(etapas["der"])} | descartados: {len(etapas["desc"])}')
    for lado, r in zip(['izquierda', 'derecha'], etapas["rectas"]):
        print(f'Recta {lado}: pendiente = {r[0]:6.3f}  /  ordenada al origen = {r[1]:7.1f}')

    f_lines_prob = cv2.cvtColor(etapas["frame"], cv2.COLOR_BGR2RGB)     # Segmentos de Hough sobre el frame (RGB)
    for seg in etapas["desc"]:
        cv2.line(f_lines_prob, (int(seg[3]),int(seg[4])), (int(seg[5]),int(seg[6])), (255,255,0), 2)
    for seg in etapas["izq"]:
        cv2.line(f_lines_prob, (int(seg[3]),int(seg[4])), (int(seg[5]),int(seg[6])), (0,255,0), 2)
    for seg in etapas["der"]:
        cv2.line(f_lines_prob, (int(seg[3]),int(seg[4])), (int(seg[5]),int(seg[6])), (255,0,0), 2)
    frame_out = cv2.cvtColor(etapas["frame_out"], cv2.COLOR_BGR2RGB)

    imshow(etapas["f_blur"], title=f"{video} - Frame {FRAME_REP} - Escala de grises + Gaussian Blur {K_BLUR}x{K_BLUR}", archivo=f'{nombre}_01_gris.png')
    imshow(etapas["edges"], title=f"{video} - Canny - U1={CANNY_TH1} | U2={CANNY_TH2}", archivo=f'{nombre}_02_bordes.png')
    imshow(mask, title=f"{video} - Máscara de la ROI", archivo=f'{nombre}_03_mascara_roi.png')
    imshow(etapas["edges_roi"], title=f"{video} - Bordes dentro de la ROI", archivo=f'{nombre}_04_bordes_roi.png')
    imshow(f_lines_prob, color_img=True, title=f'{video} - Hough: izq. (verde, {len(etapas["izq"])}) | der. (rojo, {len(etapas["der"])}) | desc. (amarillo, {len(etapas["desc"])})', archivo=f'{nombre}_05_hough.png')
    imshow(frame_out, color_img=True, title=f"{video} - Líneas del carril", archivo=f'{nombre}_06_lineas.png')

print(f'\nCapturas guardadas en: {CAPTURAS}')
plt.show()
