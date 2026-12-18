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

En **Ajustes → Familia** el primer miembro administra el acceso de hasta seis personas. Los demás miembros existentes conservan acceso completo hasta que el administrador lo cambie. Revisa cada perfil antes de compartir datos sensibles.

| Perfil | Puede consultar | Puede registrar |
| --- | --- | --- |
| Administrador | Todos los módulos y el historial de cambios | Todos los datos, invitaciones y permisos |
| Madre, padre o familiar | Todos los módulos, incluidos Economía, fotos, tickets y salud | Todos los datos compartidos, incluidas correcciones y borrados |
| Cuidador | Tomas y pañales | Ambos tipos, solo tomas o solo pañales, según el perfil |
| Cuidador de consulta | Tomas y pañales | Ninguno |

Elige los permisos y crea una invitación. El código caduca a los 15 minutos y solo sirve para una incorporación. Compártelo por un canal privado, pues lo puede canjear la primera cuenta que lo reciba. La siguiente invitación sustituye a la anterior. Retirar a alguien cierra también la invitación abierta.

**Mi turno** muestra las últimas 24 horas. Firestore autoriza la lectura de los registros de tomas y pañales, incluidos sus campos históricos, sin limitarla al periodo que presenta la pantalla. Los cuidadores necesitan conexión para iniciar sesión y registrar. La familia corrige los registros. Los pañales de un turno se incluyen en el historial y en el consumo, pero no descuentan existencias automáticamente porque la talla y el inventario están en la configuración privada. Ajusta el stock en Pañales.

El historial muestra al administrador hasta 40 acciones recientes anotadas por la aplicación. No almacena los precios ni el contenido clínico de los cambios. No es una auditoría exhaustiva de otras aplicaciones, importaciones masivas ni intervenciones desde la consola.

La retirada bloquea nuevas lecturas y escrituras en el servidor. Un dispositivo desconectado puede conservar los datos antiguos hasta que se reconecte. Origo intenta borrar sus copias locales al perder acceso, cambiar de nivel o cerrar sesión. Otras pestañas abiertas pueden impedir la limpieza de la caché compartida. Las copias JSON exportadas no están cifradas y no pueden retirarse a distancia.

### Publicación y pruebas de permisos

1. Guarda una copia de las reglas activas y confirma que los dispositivos han sincronizado sus cambios.
2. Publica primero `reglas-firestore.txt` en la base predeterminada de Firestore. A partir de ese momento el código antiguo deja de admitir altas.
3. Publica la aplicación completa, incluido `js/familia.js` y `sw.js`. Actualiza todos los móviles antes de cambiar permisos. Las versiones anteriores no interpretan los registros estructurados de cuidadores.
4. Comprueba en Ajustes el perfil del administrador y la lista de miembros. Para comprobar los permisos usa familias de prueba.

Para probar localmente, inicia el emulador de Firestore con las reglas del repositorio en 127.0.0.1:8799, proyecto `demo-origo`. Ejecuta `python3 qa/reglas.py`. Para probar dos sesiones con el SDK real, guarda los módulos oficiales `firebase-app.js` y `firebase-firestore.js` de la versión 12.0.0 en un directorio externo y ejecuta `ORIGO_SDK=/ruta/al/directorio python3 qa/familia.py`. La prueba usa identidades simuladas y bloquea conexiones a producción.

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
