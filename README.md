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

## Economía

Abre **Menú → Economía** o **Preparativos → Economía**. Los dos accesos leen los mismos datos. La aplicación calcula los importes en céntimos a partir de Preparativos, Movimientos y Pañales.

- Para un regalo completo, pulsa **+ Regalo** y escribe su valor total. Marca el importe como aproximado si desconoces el precio real. Puedes completarlo más adelante.
- Si una cuna cuesta 500 € y recibes 300 € para comprarla, marca la compra y escribe 300 € en **Parte regalada del total**. El valor adquirido es 500 €, el regalo 300 € y el pago familiar 200 €. Evita registrar esos 300 € otra vez como dinero recibido.
- Para un artículo de segunda mano, escribe lo que costó y su precio nuevo de referencia. La diferencia se muestra aparte. El valor adquirido histórico incluye las compras originales, incluso si se venden o se registra un abono después. El neto familiar descuenta esos abonos. Un regalo prometido no se suma hasta recibirlo. Los préstamos no se suman.
- Si ya apuntaste los pañales en otra sección, usa **Solo stock** al añadirlos al inventario. Puedes editar el importe desde Pañales. Los ajustes de cantidad no generan compras.
- Los presupuestos se basan en el desembolso neto. **Por pagador** agrupa pagos brutos según el nombre introducido. Usa siempre el mismo nombre. Los movimientos antiguos sin fecha o sin pagador siguen incluidos en el total general.
- En **Ticket, plazos y seguimiento** puedes marcar un pago mensual. Confirma los siguientes pagos desde Movimientos. La previsión del próximo mes combina estos importes, la media de gastos rápidos de los últimos tres meses cerrados con datos (mínimo dos) y reposición estimada de pañales. El primer año se estima desde el nacimiento. Las estimaciones dependen de la continuidad del registro y no generan cargos.
- En **Informes**, elige filtros y abre **Imprimir / PDF** para guardar como PDF desde el diálogo de impresión del dispositivo. El CSV incluye los nombres y notas. Los tickets se guardan como fotos compartidas con la familia. Ocultar importes solo oculta el panel en pantalla.

Prueba local sin Firebase mediante `python3 qa/economia.py`. La prueba de dos dispositivos de `qa/test.py` también verifica el reparto de un regalo parcial.
