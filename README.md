# Origo

App web para seguir al bebé. Página estática (sin servidor ni compilación), publicada con GitHub Pages.

- `index.html`: estructura de la página.
- `css/origo.css`: estilos.
- `js/01-config.js` … `js/13-inicio.js`: el código, por bloques, en orden de carga (detalle en `TRASPASO.md` → «Archivos»).
- `assets/`: logo, iconos e ilustraciones de la escena.
- `sw.js` y `manifest.webmanifest`: instalación en el móvil y uso sin conexión.
- `TRASPASO.md`: guía técnica y estado del proyecto.
- `reglas-firestore.txt`: reglas de seguridad de Firestore.
- `qa/`: pruebas automáticas (Chromium).

## Acceso familiar y privacidad

Para desplegar esta versión, publica primero las reglas de `reglas-firestore.txt` en Firestore y después actualiza la web y los dispositivos. Las reglas anteriores permiten unirse en cualquier momento. Las nuevas mantienen a los miembros actuales y cierran las altas por defecto. Los clientes anteriores deben actualizarse para abrir invitaciones.

En Ajustes → Familia, el primer miembro de la lista puede abrir el acceso durante 15 minutos o cerrarlo antes. El código es permanente y admite varias altas hasta llegar a seis miembros. Cualquiera que ya tenga el código podrá entrar durante ese tiempo. Cerrar la invitación conserva los accesos existentes. Los miembros comparten la edición de los datos. Las copias JSON no están cifradas.

## Patrones en Inicio

Después del nacimiento se comparan dos periodos consecutivos de 24 horas. Los intervalos entre tomas y las vigilias se calculan localmente con siete días de registros. Se consideran intervalos de 10 minutos a 12 horas, con al menos seis muestras repartidas en tres días. La estimación usa la mediana y un margen de medio rango intercuartílico, como mínimo diez minutos. Se ocultan franjas pasadas o muy variables. Son aproximaciones descriptivas que dependen de la continuidad del registro.

## Pruebas

- `node qa/patrones.js` comprueba intervalos, sueño y fechas.
- `python3 qa/reglas.py` requiere el emulador de Firestore en 127.0.0.1, puerto 8799, proyecto demo-origo, con las reglas de este repositorio cargadas.
- `python3 qa/e2e_pruebas_usuario.py`, `python3 qa/test.py` y `python3 qa/sw.py` requieren Playwright y Chromium.
