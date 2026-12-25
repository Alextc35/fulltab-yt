<p align="center">
  <img src="extension/icons/128.png" width="88" height="88" alt="Logo de FullTab">
</p>

<h1 align="center">FullTab para YouTube</h1>

<p align="center">
  <strong>Más vídeo en la misma ventana.</strong><br>
  Llena la pestaña con <kbd>Shift</kbd> + <kbd>T</kbd> o lleva el vídeo contigo con <kbd>P</kbd>.
</p>

<p align="center">
  <a href="#instalación">Instalación</a> ·
  <a href="#modo-fulltab">Modo FullTab</a> ·
  <a href="#modo-imagen-en-imagen">Modo Imagen en Imagen</a> ·
  <a href="#volumen">Volumen</a> ·
  <a href="#atajos">Atajos</a> ·
  <a href="LICENSE">MIT License</a>
</p>

| Vista predeterminada | Modo FullTab |
| :---: | :---: |
| [![YouTube con el buscador, el título y el canal visibles](docs/images/youtube.jpg)](docs/images/youtube.jpg) | [![El mismo fotograma de New DeskTab ocupa toda la pestaña](docs/images/fulltab.jpg)](docs/images/fulltab.jpg) |

<p align="center">
  <sub>El mismo fotograma de <a href="https://www.youtube.com/watch?v=c87Vxgl1c90">New DeskTab</a> en una pestaña de 960 × 540 píxeles. Pulsa una captura para verla en grande.</sub>
</p>

## Instalación

FullTab funciona en YouTube de escritorio con Chromium 114 o posterior.

1. Descarga el proyecto y descomprímelo en una carpeta que quieras conservar.
2. Abre `chrome://extensions` en Chrome o `edge://extensions` en Edge.
3. Activa **Modo de desarrollador** y pulsa **Cargar descomprimida**.
4. Selecciona la carpeta [`extension`](extension/), donde está `manifest.json`. Si tienes el paquete `FullTab.zip`, selecciona directamente la carpeta que obtuviste al descomprimirlo.
5. Recarga YouTube. Al mover el ratón sobre el vídeo verás dos botones nuevos entre **Configuración** y **Modo cine**.

## Modo FullTab

Si tienes YouTube a un lado de la pantalla, puedes aprovechar toda esa ventana sin ocultar las pestañas ni la barra de direcciones.

| 1 · Ampliar el vídeo | 2 · Volver a la página |
| :--- | :--- |
| ![Botón Modo FullTab con las esquinas hacia fuera](docs/images/activar-fulltab.png) | ![Botón Vista predeterminada con las esquinas hacia dentro](docs/images/volver.png) |
| Pulsa **Modo FullTab** o <kbd>Shift</kbd> + <kbd>T</kbd>. El reproductor ocupa toda la pestaña. | Pulsa **Vista predeterminada** o repite <kbd>Shift</kbd> + <kbd>T</kbd>. Volverás a ver el título y los comentarios. |

**Prueba a cambiar el tamaño de la ventana.** El vídeo se adapta y conserva sus proporciones. Si el formato de la ventana y el del vídeo son distintos, verás franjas negras.

Puedes pasar directamente de FullTab a **Modo cine** con <kbd>T</kbd>. Para hacer el camino inverso, pulsa <kbd>Shift</kbd> + <kbd>T</kbd>.

Si haces doble clic en el vídeo desde FullTab, entrarás en pantalla completa. Haz doble clic otra vez para volver a FullTab.

## Modo Imagen en Imagen

Para seguir viendo el vídeo mientras trabajas en otra aplicación, ábrelo en la ventana flotante de Chromium.

| 1 · Abrir la ventana flotante | 2 · Devolver el vídeo a la pestaña |
| :--- | :--- |
| ![Botón de imagen en imagen con una ventana pequeña abajo a la derecha](docs/images/activar-pip.png) | ![Botón de salida con una flecha hacia la ventana superior izquierda](docs/images/salir-pip.png) |
| Pulsa **Modo Imagen en Imagen** o <kbd>P</kbd>. Mueve la ventana a una esquina y ajusta su tamaño. | Vuelve a la pestaña de YouTube y pulsa **Salir de Imagen en Imagen** o <kbd>P</kbd>. |

**¿El reproductor se ha quedado en negro?** Es normal. Mientras el vídeo se reproduce en la ventana flotante, YouTube reserva su espacio en la página. Puedes cambiar entre FullTab, modo cine y vista predeterminada sin interrumpir la reproducción flotante.

## Volumen

Pasa el ratón por el altavoz y arrastra el control hacia la derecha. La barra se amplía por tramos **sin subir el volumen por sí sola**. Puedes seguir arrastrando sin soltar el botón.

| 1 · Volumen original al 100 % | 2 · Amplificación al 200 % |
| :--- | :--- |
| ![Barra blanca al 100 % con el siguiente tramo disponible](docs/images/volumen-100.png) | ![Barra al 200 % con el primer tramo de amplificación en rojo](docs/images/volumen-200.png) |
| El tramo blanco llega al máximo de YouTube. La barra se alarga hasta el **200 %**. | El rojo indica la amplificación adicional. Al alcanzar el **200 %**, se abre el tramo siguiente. |

| 3 · Amplificación al 300 % | 4 · Volumen máximo al 400 % |
| :--- | :--- |
| ![Barra al 300 % con el último tramo disponible](docs/images/volumen-300.png) | ![Barra al 400 % con los tres tramos de amplificación completos](docs/images/volumen-400.png) |
| Al llegar al **300 %**, la barra se expande por última vez. | El **400 %** es el límite. Arrastra hacia la izquierda para reducir la amplificación. |

Para afinar el ajuste, usa la rueda sobre el control o las flechas con la barra enfocada. Cada paso equivale a cinco puntos porcentuales.

> [!NOTE]
> La amplificación se reinicia al cambiar de vídeo. Sube el volumen poco a poco. Si el sonido se distorsiona, reduce la ganancia. Algunos vídeos protegidos no permiten amplificación.

## Atajos

| Tecla | Acción en la pestaña de YouTube |
| :--- | :--- |
| <kbd>Shift</kbd> + <kbd>T</kbd> | Entrar o salir de FullTab |
| <kbd>P</kbd> | Abrir o cerrar Imagen en Imagen |

**En pantalla completa**, los botones se ocultan y los atajos siguen disponibles. <kbd>Shift</kbd> + <kbd>T</kbd> sale de pantalla completa y activa FullTab. <kbd>P</kbd> abre Imagen en Imagen y recupera en la pestaña la vista que usabas antes de ampliar el vídeo (predeterminada, cine o FullTab).

Si estás escribiendo en el buscador o en un comentario, haz clic en el reproductor antes de usar los atajos.

## Compatibilidad y privacidad

- **Reproductor de escritorio.** Funciona en páginas de vídeo y directos de `www.youtube.com`. Los Shorts y los reproductores incrustados quedan fuera de su alcance.
- **Controles originales.** FullTab amplía el reproductor de YouTube y conserva los subtítulos, la calidad y la posición de reproducción. La transición respeta la preferencia del sistema de reducir el movimiento.
- **Ejecución local.** La extensión no recopila datos, no realiza peticiones de red propias y no necesita un proceso en segundo plano. Los iconos se incluyen en el paquete.

<details>
<summary><strong>Desarrollo, pruebas y capturas</strong></summary>

La versión **1.2.0** usa Manifest V3 y se carga directamente desde [`extension/`](extension/). No requiere compilación. Node.js y Playwright solo se usan para las pruebas y la generación de recursos.

Desde la raíz del proyecto, prepara el navegador de pruebas y ejecuta la comprobación en YouTube.

```powershell
npm ci --prefix tests
node tests/node_modules/playwright/cli.js install chromium --no-shell
node tests/volume.cjs
node tests/real.cjs
```

- [`tests/screenshots.cjs`](tests/screenshots.cjs) captura el vídeo de New DeskTab y los controles en un perfil temporal de Chromium. Ejecuta `node tests/screenshots.cjs` para regenerar las diez imágenes de esta guía o `node tests/screenshots.cjs --volume-only` para actualizar solo las cuatro de volumen.
- [`tests/icons.cjs`](tests/icons.cjs) genera los cuatro tamaños del logo. Se ejecuta con `node tests/icons.cjs`.

Las pruebas en YouTube y las capturas dependen de la disponibilidad de los vídeos y del sitio. Los SVG de [LinkedIn](https://cdn.jsdelivr.net/npm/simple-icons@11.15.0/icons/linkedin.svg) y [GitHub](https://cdn.jsdelivr.net/npm/simple-icons@11.15.0/icons/github.svg) proceden de Simple Icons 11.15.0.

</details>

---

<p align="center">
  Creado por <strong>Alejandro Téllez Corona</strong><br>
  <a href="https://www.linkedin.com/in/alejandrotellezcorona/">LinkedIn</a> ·
  <a href="https://github.com/Alextc35/newdesktab">New DeskTab</a> ·
  <a href="LICENSE">MIT License</a>
</p>
