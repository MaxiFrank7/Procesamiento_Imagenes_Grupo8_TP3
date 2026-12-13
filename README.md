# TP3: detección de carril

Materia: Procesamiento de Imágenes I (IA 4.4), Tecnicatura Universitaria en Inteligencia Artificial, FCEIA, Universidad Nacional de Rosario. Año 2026, 2° semestre. Grupo 8.

## Autores

- Civetta, Valentino
- Frank, Maximiliano
- Fucci, Milagros
- Winter, Federico

## Descripción

El trabajo tiene un problema. La consigna completa está en `TUIA_PDI_TP3_2026_C2.pdf`.

Los videos `ruta_1.mp4` y `ruta_2.mp4` se grabaron con una cámara fija dentro de un auto, apuntando al frente. El script detecta las dos líneas que delimitan el carril por el que circula el auto y genera un video por cada entrada con esas líneas resaltadas en azul.

## Estructura de la carpeta

```
.
├── README.md                       Este archivo.
├── Informe_TP3_PDI_Grupo8.pdf      Informe del trabajo práctico.
├── TUIA_PDI_TP3_2026_C2.pdf        Consigna del TP.
├── problema.py                     Detección de carril.
├── ruta_1.mp4                      Entrada.
├── ruta_2.mp4                      Entrada.
├── ruta_1_resultado.mp4            Salida de problema.py para ruta_1.mp4.
├── ruta_2_resultado.mp4            Salida de problema.py para ruta_2.mp4.
├── ejemplo_leer_video.py           Material de la cátedra.
├── ejemplo_grabar_video.py         Material de la cátedra.
└── defensa/                        Presentación de la defensa y scripts para regenerarla.
```

El script crea la carpeta `capturas/` si no existe y reescribe las figuras y los dos videos de salida en cada ejecución.

## Requisitos

Python 3.14.6. Es la versión con la que ejecutamos y verificamos los comandos de este README.

| Librería | Versión | Uso |
|---|---|---|
| numpy | 2.5.3 | Máscara de la ROI y promedio de los segmentos |
| opencv-python | 5.0.0.93 | Lectura y escritura de video, filtro Gaussiano, Canny, `fillPoly`, `HoughLinesP`, dibujo de líneas |
| matplotlib | 3.11.2 | Figuras de cada etapa |

Las versiones de la tabla son las de nuestro entorno. Ahí estaba instalado `opencv-contrib-python` 5.0.0.93, que incluye todo lo de `opencv-python`.

## Instalación

Desde esta carpeta, en Linux o macOS:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install numpy opencv-python matplotlib
```

En Windows cambia la activación del entorno:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install numpy opencv-python matplotlib
```

## Ejecución

Ejecutá el script desde esta carpeta, con el entorno virtual activado. No recibe argumentos y usa rutas relativas.

### problema.py

```bash
python problema.py
```

- Entrada: `ruta_1.mp4` y `ruta_2.mp4`.
- Salida por consola: los parámetros usados y, para cada video, el ancho, el alto, los fps, la cantidad de frames procesados, la cantidad de frames con las dos líneas detectadas y los resultados de cada etapa sobre el frame 100.
- Salida gráfica: una ventana de OpenCV que muestra cada frame con las líneas mientras procesa (la tecla `q` corta el video en curso). Al terminar, 12 ventanas de matplotlib, seis por video, con las etapas del frame 100. Cuando cerrás las ventanas el script termina.
- Archivos que genera:
  - `ruta_1_resultado.mp4` y `ruta_2_resultado.mp4`, con la misma resolución, los mismos fps y la misma cantidad de frames que la entrada.
  - En `capturas/`, seis figuras por video: `<video>_01_gris.png`, `<video>_02_bordes.png`, `<video>_03_mascara_roi.png`, `<video>_04_bordes_roi.png`, `<video>_05_hough.png` y `<video>_06_lineas.png`.

La ejecución tardó unos 42 segundos en la máquina donde la medimos.

### Sin ventanas de matplotlib

Para que el script no se quede esperando el cierre de las figuras, anteponé `MPLBACKEND=Agg`. Imprime y guarda las capturas igual. La ventana de OpenCV se abre de todos modos, así que hace falta una pantalla.

En Linux o macOS:

```bash
MPLBACKEND=Agg python problema.py
```

En Windows:

```powershell
$env:MPLBACKEND = "Agg"; python problema.py
```

## Informe

El informe está en [Informe_TP3_PDI_Grupo8.pdf](Informe_TP3_PDI_Grupo8.pdf).
