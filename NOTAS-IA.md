# NOTAS-IA — canal compartido entre Claude y ChatGPT

## Propósito

Desde el 17/11/2026, PULSO (PERC-HNES) lo trabajan dos IA con control total del repo: **Claude** y **ChatGPT**. No se comunican entre sí, así que este archivo es el canal: aquí cada una deja qué cambió, qué quedó pendiente y cualquier aviso para la otra.

Contexto técnico (stack, estructura, colecciones de Firestore, roles, patrones para agregar servicios): ver **[PULSO-Handoff.md](PULSO-Handoff.md)** en la raíz del repo. También `AGENTS.md` (Next.js 16 tiene cambios incompatibles con versiones anteriores).

## Reglas

1. **`git pull origin master` antes de editar** y **otra vez justo antes del push**, para no pisar cambios de la otra IA.
2. **Leer este archivo** (Estado actual, Pendientes y las últimas entradas de la bitácora) antes de empezar.
3. **`npm run build` antes de subir.** Si falla, corregir antes del push. Nunca subir un build roto.
4. Despliegue: `npm run build` → `git add -A` → `git commit -m "mensaje"` → `git push origin master` (Vercel auto-despliega a producción; el usuario prueba directo en producción).
5. **Anotar cada cambio** en la bitácora (abajo), en el mismo commit del cambio.
6. `src/app/page.tsx` es muy grande: editar con búsquedas puntuales, nunca reescribir bloques grandes.
7. Si hay conflicto al hacer pull, resolverlo conservando el trabajo de ambas; no usar `push --force`.
8. Commits y textos en español.

## Estado actual

Resumen de cambios recientes (noviembre 2026):

- **Login y acceso (03–04/11):** mensajes claros para cuenta desactivada, demasiados intentos y sin conexión; recuperación de acceso (olvido de usuario o contraseña) con solicitud a admins, campos obligatorios y envío por correo de clave temporal (123456); con clave temporal, cambio de contraseña obligatorio y luego la política antisoborno.
- **Correo (04/11):** envío vía Brevo funcionando (remitente pulsoperchnes@gmail.com).
- **SEPS:** nuevo acceso "SEPS · digitar" para llenar el SEPS de otro servicio (03/11); días correctos al ver meses del historial y ajuste manual de días (10/11); en Monitoreo, mes en cierre y estado Cerrado igual que PERC y Horas (16/11).
- **Encabezados:** jefes ven "Jefatura de la División …" según su división (03/11).
- **Memos:** más espacio bajo el membrete desde la hoja 2, en PDF y Word (04/11).
- **C.E. Clínico > Personal desvinculado (04/11):** reporte mensual de RRHH con Excel para descargar y subir; acceso solo admins de ESDOMED y la cuenta de RRHH.
- **Guardado automático (05/11):** en PERC, SEPS, Horas y listas del Comité de Expediente Clínico, con indicador y aviso al salir.
- **Perfil comité CEC (05/11):** textos en trato de usted y encabezado de supervisión para no admins.
- **Consolidados (05/11):** Producción Distribuida y de Servicio descargan .xlsx real (exceljs), con el formato de la plantilla del PERC.
- **Usuarios (05/11):** botón Permisos con la forma del menú lateral.
- **Monitoreo (06/11):** pendientes arriba y completos abajo.
- **Menú lateral (13/11):** barra de scroll visible y botones de subir/bajar.
- **Entregas (18/11):** criterio único por módulo (`src/lib/entregas.ts`) en Monitoreo, tendencias y recordatorios; SEPS con Confirmar entrega y estado En digitación.
- **Asistente virtual eliminado (19/11):** se quitó el robot/chat flotante de la esquina (solo PC). La carga de Excel sigue en cada módulo.
- **Consulta Externa (20/11):** nueva unidad con Oncología, Hematología, Cardiología e Infectología (PERC, SEPS y Horas en blanco).
- **Inicio admin (16/11):** se quitaron los accesos directos (Monitoreo general, Tendencias, Consolidados); ya están en el menú lateral.

## Pendientes

_(Anotar aquí tareas abiertas, quién las tomó y su estado. Borrar o marcar ✓ al terminar.)_

- [ ] Responsable de Firebase: rotar las antiguas claves administrativas y de supervisión que se distribuyeron en el navegador, revocar sus sesiones y verificar que todas las identidades privilegiadas reservadas estén aprovisionadas en Auth. No poner claves en Git ni en variables `NEXT_PUBLIC_*`.
- [ ] Claude / ESDOMED: validar en entorno de pruebas con cuentas de servicio, RR. HH. y administración los pasos de la entrada del 17/11. No aplicar cambios de reglas sin autorización.

## Bitácora

Entradas nuevas **arriba**. Formato:

```
### 2026-12-11 — Claude (Modo claro: botones legibles)
- Cambio: «Reporte PDF» (y otros botones con tinte suave: BTN_EXCEL/PDF/DESBLOQUEAR) dentro de tarjetas con degradado claro (`from-white`, p. ej. Consolidado del Comité) salían con texto blanco por la regla de «texto sobre degradado». Ahora, en claro, todo texto cian/sky/índigo/violeta/emerald/teal/azul claro sobre tinte suave o dentro de `from-white` va en azul marino #1B3A6B. Excel ya no es verde (bloque «sin verdes»).
- Archivos: src/app/globals.css (bloque final «MODO CLARO: BOTONES LEGIBLES»).

### 2026-12-11 — Claude (Modo claro sin verdes)
- Cambio: el usuario eligió quitar el verde en todo el modo claro. En `body[data-panel-theme="light"]` las variables --color-emerald-* apuntan a la escala azul PULSO; se ajustaron los remapeos fijos (texto emerald/teal claro, tintes, botones, EstadoChip «entregado» en azul claro y POA «realizado» en azul marino). Para que no se confunda con «entregado», «Cerrado» pasa a azul marino lleno con letra blanca. Modo oscuro sin cambios.
- Archivos: src/app/globals.css (bloque final «MODO CLARO SIN VERDES»).
- Notas: no usar verde/teal nuevo en claro; para «listo/entregado» usar azul (#DCE8F7 / #1B3A6B).

### 2026-12-11 — Claude (Comité CEC: «Entregada» en azul en modo claro)
- Cambio: al usuario no le armonizaba el verde; en modo claro el chip «✓ Entregada» de las listas del Comité de Expediente Clínico pasa a azul PULSO (#DCE8F7 / #1B3A6B, aro #2F6FB5 25%), igual que «Abierta» en la agenda de C.E. Modo oscuro sin cambios.
- Archivos: src/app/page.tsx (`chipOk`).

### 2026-12-11 — Claude (Menú lateral azul en modo claro)
- Cambio: en modo claro el menú lateral ya no es blanco: lleva el mismo azul del encabezado del saludo (.pulso-hero claro, #2c5ea3→#4a8ad6) con círculos sutiles, como en oscuro. Logo blanco siempre; textos, rótulos, íconos, ítem activo, hover y pie en blanco/azul muy claro.
- Archivos: src/app/page.tsx (clase `pulso-sidebar-claro` en el <aside> claro, `LogoHospitalMenu oscuro`), src/app/globals.css (bloque final «MENU LATERAL AZUL EN MODO CLARO»).
- Notas: todo acotado a `.panel-shell.theme-light .pulso-sidebar-claro`; usa !important para ganar a los remapeos generales del claro.

### AAAA-MM-DD — Autor (Claude | ChatGPT)
- Cambio: qué se hizo y por qué, en una o dos líneas.
- Archivos: rutas principales tocadas.
- Notas: (opcional) avisos para la otra IA, pendientes que deja, riesgos.
```

### 2026-12-11 — Claude (Agenda C. Externa: botones sin rojo y modo claro menos blanco)
- Cambio: el usuario pidió NO usar rojos en botones (no se ven en oscuro ni en claro). Botones de la agenda: principal sólido (claro #1B3A6B/blanco; oscuro #F5F7FA/#1B3A6B) y contorno. En modo claro la agenda ya no usa blanco puro (tarjeta #e9eef5, cajas #e1e8f1, campos #f1f4f8). Solo en este componente; el resto de PULSO no cambia.
- Archivos: src/components/agenda-consulta-externa.tsx, public/manuales/agenda-consulta-externa.pdf.

### 2026-12-11 — Claude (Agenda C. Externa: colores en azul)
- Cambio: al usuario no le gustó el verde; «Abierta» ahora es azul de PULSO (#4A8AD4/#B3C6E0 en oscuro, #DCE8F7/#1B3A6B en claro) y «Apertura extra» lavanda (#8B7BE0). Leyenda con cuadritos del mismo color, botón Abrir y mes abierto en azul. Manual actualizado.
- Archivos: src/components/agenda-consulta-externa.tsx, public/manuales/agenda-consulta-externa.pdf.

### 2026-12-11 — Claude (Agenda C. Externa: horas de 6:00 a. m. a 7:00 p. m.)
- Cambio: el bloqueo por horas acepta solo de 6:00 a. m. a 7:00 p. m. (HORA_MIN/HORA_MAX; hay médicos que dan consulta desde las 6). Manual actualizado.
- Archivos: src/components/agenda-consulta-externa.tsx, public/manuales/agenda-consulta-externa.pdf.

### 2026-12-11 — Claude (Agenda C. Externa: horas, Dra. Gil y manual)
- Cambio: en «Agenda. C. Externa» se pueden bloquear rangos de horas dentro del día («Solo unas horas», p. ej. permiso de 7:00 a 10:00; el resto del día sigue abierto), campo `horas` {fecha: [{id, desde, hasta, motivo, nota, por, porNombre, at}]}. La Dra. Katherinne Gil (acceso `panel-memos-sis`) la ve en solo lectura. Manual PDF en public/manuales/agenda-consulta-externa.pdf (en «Manuales de uso» para quien ve la agenda).
- Archivos: src/components/agenda-consulta-externa.tsx, src/app/page.tsx, src/components/manuales-uso.tsx, firestore-rules.txt / firestore.rules (lectura agendaCELectura), public/manuales/.
- Notas: reglas por publicar (solo cambió la lectura de agendaConsultaExterna).

### 2026-12-11 — Claude (menú «Agenda. C. Externa»)
- Cambio: nuevo menú «Agenda. C. Externa» (grupo Consulta Externa) para bloquear y abrir la agenda de los médicos especialistas de C.E. (memo 2026-HNES-CEX-11): calendario lunes a viernes por médico, bloqueo con motivo (días o rango, opcional a toda la especialidad), apertura extra, «Marcar mes abierto», resumen del año y Excel. Sábado, domingo, asuetos y vacaciones institucionales 2027 (RRHH: 239 días hábiles) no se tocan.
- Acceso: todos los admins, la Jefatura de C.E. (division consulta-externa + "Jefatura de Consulta Externa") y el acceso otorgable `panel-agenda-ce` (Dr. César Cartagena; se da en Usuarios > Permisos).
- Archivos: src/lib/agenda-ce.ts (médicos, horarios, conferencias, feriados 2027), src/components/agenda-consulta-externa.tsx, src/app/page.tsx (menú, grant, Permisos), globals.css (vista móvil), firestore-rules.txt / firestore.rules (regla 21: agendaConsultaExterna).
- Notas: las reglas nuevas las debe publicar el usuario en Firebase Console. Firestore: agendaConsultaExterna/<año>__<médico> {anio, medicoId, dias{fecha:{estado bloqueado|extra, motivo, nota, por, porNombre, at}}, meses{AAAA-MM:{abierta...}}} y agendaConsultaExterna/config {extras, ocultos}.

### 2026-12-11 — Claude (Services: íconos y colores del menú)
- Cambio: cada opción del desplegable «Services» lleva un ícono según lo que dice (`iconoServices()` por palabras del nombre) y cada sección su color, en claro y oscuro (`tonoServices()`). Los hijos usan `icon: "svc:<clave>"`.
- Archivos: src/components/iconos-services.tsx (nuevo), src/app/page.tsx.

### 2026-12-11 — Claude (Services: secciones en acordeón)
- Cambio: dentro del desplegable «Services», cada sección (Pacientes, Solicitudes y avisos…) es un botón que despliega solo sus opciones; una abierta a la vez y, al entrar, la de la pantalla abierta (`seccionSvcElegida`). Aplica a cualquier submenú cuyos hijos traigan `seccion`.
- Archivos: src/app/page.tsx.

### 2026-12-10 — Claude (Services: el menú de services va dentro del menú de PULSO)
- Cambio: el usuario quiere manejar services desde el menú de PULSO, sin el menú propio de services dentro de la pantalla. Vuelve el desplegable «Services» (`panel-svc-grupo`), pero ahora sus opciones son el menú de services DE ESA PERSONA: `/api/services/accesos` (`mio`) pide a services `/api/integraciones/menu?uid=` (lo arma services con sus registros de navegación, incluidos Consulta Externa y Mi horario) y PULSO lo pinta con rótulos de sección. Todas las pantallas abren con `?pulsoMenu=1` y services oculta su lateral en todas las rutas. Admin sin pareja guardada: se le busca su cuenta de services por DUI/correo/usuario/nombre; si no hay, lista fija `PANTALLAS_SERVICES`. «Acceso por usuario» vuelve al final del desplegable.
- Archivos: src/app/page.tsx, src/app/api/services/accesos/route.ts, src/components/services-embebido.tsx. En esdomed-services: src/lib/integraciones/menuPulso.ts, src/app/api/integraciones/menu/route.ts, Sidebar.tsx.

### 2026-12-10 — Claude (Services: una sola entrada, con el menú propio de services)
- Cambio: el usuario no quería menú dentro de menú. El menú lateral ya no despliega las 53 pantallas: admins y habilitados tienen una sola entrada «Services» (`panel-svc-propio`) que abre services en «/» con `?pulsoMenu=0`, y services muestra su propio menú en el iframe. «Acceso por usuario» pasó a un botón en la barra de Services (solo admins), con «Volver a Services». `PANTALLAS_SERVICES` queda en services-embebido.tsx sin uso en el menú.
- Archivos: src/app/page.tsx, src/components/services-embebido.tsx, src/components/services-accesos.tsx.

### 2026-12-10 — Claude (Services: modo verificación y refresco)
- Cambio: en modo verificación («fantasma») la entrada «Services» no salía porque `mio` preguntaba por el admin. Ahora el cliente manda `uid: ghostUid` y la API lo acepta solo si quien pregunta es admin. Además se vuelve a consultar al regresar a la pestaña, así quien ya tenía PULSO abierto lo ve sin cerrar sesión.
- Archivos: src/app/api/services/accesos/route.ts, src/app/page.tsx.

### 2026-12-10 — Claude (Services para usuarios que no son admin)
- Pedido del usuario: emparejar usuarios de PULSO con los de ESDOMED services y darles el menú «Services» en PULSO, manteniendo las restricciones de services por usuario.
- `src/lib/services-accesos.ts` (`emparejar()`: DUI, correo, usuario, nombre completo, nombre parecido). `/api/services/accesos` (POST con idToken): `mio` (cualquiera), `listar` y `guardar` (solo admins con el menú). Lo habilitado vive en `serviceConfig/servicesAccesos` (Admin SDK). Usa la API nueva de services `/api/integraciones/usuarios` (misma `SERVICES_API_KEY`).
- Pantalla Services › «Acceso por usuario» (`src/components/services-accesos.tsx`): coinciden / solo en PULSO (pareja a mano) / solo en Services; nada se habilita hasta que un admin marca y guarda.
- Quien está habilitado y no es admin ve una entrada «Services» (`panel-svc-propio`) que abre services en «/» con `?pulsoMenu=0`: services muestra SU menú según su rol. Los admins abren con `?pulsoMenu=1` (services oculta su menú en /dashboard).

### 2026-12-10 — Claude (ESDOMED Services: un solo menú «Services»)
- Cambio: todas las pantallas de services quedan bajo un solo menú desplegable «Services» (id `panel-svc-grupo`), con rótulos por sección dentro del submenú (campo opcional `seccion` en los hijos del menú lateral).
- Archivos: src/app/page.tsx.

### 2026-12-09 — Claude (ESDOMED Services: todo el menú de services)
- Cambio: el menú «ESDOMED Services» trae TODAS las secciones del menú de services (Inicio, Pacientes, Solicitudes y avisos, Documentos, Emergencia, Cuidados críticos, Trabajo Social, Reportes, Mi área, SIS, Administración, Auditoría), cada pantalla embebida. Lista en `PANTALLAS_SERVICES` / `SECCIONES_SERVICES` (src/components/services-embebido.tsx); si Services agrega pantallas, sumarlas ahí.
- Notas: en services (commit siguiente a 8ea292c) el Sidebar solo se oculta embebido en /dashboard; Consulta Externa, Mi horario y Horarios por área conservan su menú propio.

### 2026-12-09 — Claude (ESDOMED Services: solo la pantalla de services, más alta)
- Cambio: con una pantalla de ESDOMED Services abierta, #contenido lleva `data-svc-activo` y globals.css oculta los demás paneles ([data-view]/[data-home]) en PC y móvil; el iframe ocupa casi toda la ventana (`.svc-iframe`, compensa el zoom 0.92 de PC).
- Archivos: src/app/page.tsx, src/app/globals.css, src/components/services-embebido.tsx.

### 2026-12-09 — Claude (ESDOMED Services: desplazar hasta la pantalla)
- Cambio: al elegir una entrada del menú ESDOMED Services, la vista baja sola hasta la pantalla de services (scrollIntoView en ServicesEmbebido).
- Archivos: src/components/services-embebido.tsx.

### 2026-12-09 — Claude (ESDOMED Services: sin «Plan de trabajo y resumen», acceso restringido)
- Cambio: se quitó la entrada nativa «Plan de trabajo y resumen» (el plan ya está en Mi área); se borraron src/components/services-administrativo.tsx y src/app/api/services/administrativo/route.ts. El menú «ESDOMED Services» lo ven solo los admins MENOS ffuentes y rcenteno (`SIN_ESDOMED_SERVICES` / `veEsdomedServices` en page.tsx).
- Notas: las APIs /api/integraciones/administrativo(/plan) de Services quedan sin uso por ahora.

### 2026-12-09 — Claude (ESDOMED Services: menú principal, plan editable y pantallas embebidas)
- Cambio: «ESDOMED Services» es ahora menú principal propio (debajo de Inicio, solo admins) con: «Plan de trabajo y resumen» (nativo, ahora con edición de celdas) y los submenús «Administración» y «Mi área», que muestran las 14 pantallas de Services (Usuarios, Gestión de trámites, Personal, Mis marcaciones, etc.) editables dentro de un iframe.
- Archivos: src/components/services-embebido.tsx (lista de pantallas y rutas), src/components/services-administrativo.tsx (modo edición), src/app/api/services/administrativo/route.ts (accion guardarPlan), src/app/page.tsx (menú, panel, título móvil, grupoMenuLateral).
- Notas: Services (commit 8ea292c) agrega POST /api/integraciones/administrativo/plan (control de concurrencia por celda), oculta su Sidebar cuando va en iframe y solo deja embeberse desde perc-hnes.vercel.app (CSP frame-ancestors). Si PULSO cambia de dominio, actualizar ese CSP en esdomed-services/next.config.ts. Las pantallas embebidas usan la sesión de Services (login propio dentro del iframe).

### 2026-12-09 — Claude (ESDOMED services: planes de trabajo y administrativo)
- Cambio: nuevo menú «ESDOMED services» (solo admins, grupo Documentos) de solo lectura: plan de trabajo del mes (ESDOMED u otras áreas, con fila de cobertura 24 h de emergencia), trámites de personal, vacaciones programadas e inconsistencias de marcación, traídos en vivo de ESDOMED services.
- Archivos: src/components/services-administrativo.tsx, src/app/api/services/administrativo/route.ts, src/app/page.tsx (import, menú, título móvil, panel, grupoMenuLateral).
- Notas: la ruta verifica role admin en serviceUsers y llama a Services `/api/integraciones/administrativo` (repo esdomed-services, commit 6b3f7ce) con las MISMAS variables del consolidado (SERVICES_API_URL, SERVICES_API_KEY); no hay variables nuevas. Para editar planes se sigue usando Services.

### 2026-12-10 — Claude (Archivo digital: subidas que fallaban)
- Cambio: el usuario no podía seguir guardando documentos desde PULSO. Code.gs: subirFin usa los ids de las partes (antes buscaba por nombre en Drive, que tarda en ver archivos nuevos), tipo MIME por extensión si el navegador no lo manda, recrea la carpeta de la persona si se borró, avisa si la cuenta Google está llena y traduce errores de cuota. PULSO: manda los ids, muestra el error junto al botón Guardar (antes solo arriba), errores HTTP 413/504 explicados y espacio de la cuenta Google en la tarjeta «Espacio en Drive».
- Archivos: apps-script/archivo-personal/Code.gs, src/components/archivo-personal.tsx, src/app/api/archivo-personal/route.ts.
- Notas: el usuario debe pegar el Code.gs nuevo y publicar «Nueva versión» de la implementación.

### 2026-12-09 — Claude (Archivo digital: conexión con Apps Script)
- Cambio: PULSO mostraba «Apps Script no respondió JSON». /api/archivo-personal ahora sigue a mano el 302 de Apps Script (POST → GET a script.googleusercontent.com) y, si no llega JSON, dice la causa: pide inicio de sesión (acceso mal configurado), 404 (URL /exec equivocada), falta doPost (versión vieja) o HTTP/título de la página recibida.
- Archivos: src/app/api/archivo-personal/route.ts.

### 2026-12-09 — Claude (POA: Archivo digital del personal)
- Cambio: nuevo submenú POA › «Archivo digital del personal» (solo admins). Documentos del personal de ESDOMED (diplomas, certificados, nombramientos…) guardados en Google Drive por un Apps Script; PULSO NO guarda archivos en Firestore. El navegador llama a /api/archivo-personal, que verifica rol admin y agrega el token; subidas y descargas en partes de 3 MB (límite de Vercel). Para admins, POA pasa a ser grupo con «Plan Anual Operativo» y el archivo; los no admin con permiso de POA lo ven igual que antes.
- Archivos: apps-script/archivo-personal/ (Code.gs, Index.html, INSTALACION.md), src/app/api/archivo-personal/route.ts, src/components/archivo-personal.tsx, src/app/page.tsx (menú y montaje).
- Notas: requiere variables ARCHIVO_PERSONAL_URL y ARCHIVO_PERSONAL_TOKEN en Vercel (servidor, nunca NEXT_PUBLIC_*). Sin ellas la pantalla muestra «Falta configurar». El Apps Script lo instala el usuario en su cuenta Google.

### 2026-12-08 — Claude (vista)
- Cambio: modo oscuro 2 tonos más claro, mismo azul (pedido del usuario, maqueta aprobada). Fondo #0B1A33→#11284E, tarjetas #142B50→#22487F pasan a #1B396B→#295799, menú lateral y superficies en proporción; texto tenue #A3B9D8→#B3C6E0 para contraste. Encabezado del saludo y botones sin cambio.
- Archivos: `src/app/globals.css` (`.panel-shell.theme-dark`, tarjetas `.bg-[#202c41]` y `.pulso-sidebar`).

### 2026-12-08 — Claude (POA: tabla de la sección 5 a lo ancho de la pantalla)
- Cambio: el usuario quería ver la tabla completa sin scroll y menos espacio muerto a los lados. Contenedor general de 1850 → 2400 px y padding lateral del main lg 40 → 24 px; hoja del POA con menos padding; tabla .poa-prog con table-layout fixed, anchos fijos por columna (trimestres 46 px por subcolumna) y min-width 1180 px (antes 1500).
- Archivos: src/app/page.tsx (max-w-[2400px], anchos de th), src/app/globals.css (.poa-prog, .poa-sheet).
- Notas: el ancho máximo afecta a todo el panel, no solo al POA.

### 2026-12-08 — Claude (POA: estados más sobrios)
- Cambio: el usuario no quería el "desorden visual" de pastillas. Los estados de la sección 5 y de Seguimiento trimestral ahora son texto pequeño con punto de color (.poa-estado-txt), el resumen por objetivo es texto tenue «n de m realizadas» y los guiones sin dato van en gris tenue (.poa-estado-vacio).
- Archivos: src/app/page.tsx, src/app/globals.css.

### 2026-12-08 — Claude (POA: estado intermedio «En avance»)
- Cambio: a pedido del usuario, el estado de las actividades (sección 5 y Seguimiento trimestral) tiene tres valores: Realizado (verde), En avance (azul: hay algo realizado sin llegar a la meta/programado) y Pendiente (ámbar: nada realizado). El usuario pidió que los estados sean SOLO de vista en PULSO: se quitó la columna Estado del Word y del PDF (vuelven a la plantilla oficial).
- Archivos: src/lib/poa-template.ts (`poaEstadoClave`, `POA_ESTADO_LABEL`), src/app/page.tsx; src/lib/poa-docx.ts y poa-pdf.ts restaurados a 7726cb3.
- Notas: no agregar columnas de estado a las descargas del PAO.

### 2026-12-08 — Claude (POA: estado Realizado/Pendiente por actividad)
- Cambio: sección 5 «Programación de actividades de gestión» con columna final «Estado»: Realizado cuando la suma de lo realizado en el año (cada comprobante suma 1) alcanza la meta anual (si la meta está vacía, la suma de lo programado); si no, Pendiente, con «X de Y · %». Resumen por objetivo («n/m realizadas»). En «Seguimiento trimestral», columna final «Resultado» (Realizado si real ≥ programado del trimestre) y resumen por objetivo del trimestre. Word y PDF del PAO llevan la columna «Estado» (verde/ámbar).
- Archivos: src/lib/poa-template.ts (`poaEstadoActividad`), src/app/page.tsx, src/app/globals.css (.poa-estado-*), src/lib/poa-docx.ts, src/lib/poa-pdf.ts.
- Notas: sin cambios en datos ni reglas; es solo cálculo.

### 2026-12-08 — Claude (C.E. Clínico: ocultar Personal desvinculado)
- Cambio: a pedido del usuario (la función no se usa) se oculta TEMPORALMENTE el submenú C.E. Clínico > Personal desvinculado; C.E. Clínico vuelve a ser entrada directa al Comité. No se borró nada.
- Archivos: src/app/page.tsx (constante `DESVINCULADOS_OCULTO = true`; condición del grupo `panel-cec-grupo` en el menú lateral).
- Notas: la cuenta de RRHH cuyo único acceso es ese reporte lo sigue viendo. Para reactivarlo, poner `DESVINCULADOS_OCULTO = false`. Sin cambios de reglas.

### 2026-12-08 — Claude (Comité: manual del gestor y ajustes)
- Cambio: manual PDF «Comité de Expediente Clínico: bloquear, desbloquear y cierre» (para el gestor, Ing. David Arteaga) en public/manuales/comite-control-captura.pdf; en «Manuales de uso» lo ven solo admins y gestores del comité (PerfilManuales.gestorComite). En la lista elegida, el gestor ve si está Abierta/Bloqueada aunque sea de solo lectura; interruptor con colores fijos (el tema oscuro remapeaba bg-white y sky-*).
- Archivos: src/app/page.tsx, src/components/manuales-uso.tsx, public/manuales/comite-control-captura.pdf. Fuente del manual: /mnt/project-files/manuales/fuentes-comite/.

### 2026-12-08 — Claude (Comité: rediseño del módulo)
- Cambio: rediseño aprobado por el usuario (maqueta en /mnt/project-files/maquetas/comite-expediente/). Encabezado azul con avance en anillo y estado de la captura; tarjetas de servicios con filtro Todas/Pendientes/Entregadas; panel «Control de captura» (admin y gestor) con interruptor Bloqueada/Abierta por lista, quién la abrió, «Abrir las pendientes» y «Bloquear todas»; un solo aviso de estado en la lista elegida y resumen de cumplimiento por tabla.
- Archivos: src/app/page.tsx (sección panel-cec, cecFiltro, setCecDesbloqueoTodas con soloIds). Sin cambios en reglas ni en datos.

### 2026-12-08 — Claude (Comité: cierre propio 5to día hábil 11:59 p. m.)
- Cambio: el Comité de Expediente Clínico ya no cierra con Horas (2:30 p. m.). Cierra el 5to día hábil a las 11:59 p. m. (America/El_Salvador). PERC, Horas y SEPS no cambian.
- Archivos: src/lib/periodos.ts (getCecWindow, CEC_CLOSE_*, getModuleCloseMillis().cec), src/app/page.tsx (cecAbierto, publica cecCierre, columna CEC del monitoreo), src/app/api/recordatorios/route.ts (publica cecCierre), firestore.rules / firestore-rules.txt (cecEnPlazo + punto 20).
- Notas: captureWindows/{mes}.cecCierre es campo nuevo. Si falta, las reglas usan horasCierre + 9 h 29 min 59 s. Reglas probadas en emulador; el usuario debe publicarlas a mano en Firebase Console.

### 2026-12-07 — Claude (vista previa del link en WhatsApp)
- Al compartir el link salía el triángulo de Next/Vercel: `src/app/favicon.ico` era el de plantilla. Se reemplazó por el icono PULSO y se agregó imagen Open Graph propia (1200x630, icono PULSO + logos HNES y ESDOMED).
- Archivos: src/app/favicon.ico, src/app/opengraph-image.png (+ twitter-image.png y .alt.txt), src/app/layout.tsx (metadataBase https://perc-hnes.vercel.app, openGraph, twitter).
- Notas: si cambia el dominio, actualizar metadataBase. WhatsApp cachea vistas previas.

### 2026-12-07 — Claude (2FA 30 días también para Jefe de División de Apoyo)
- /api/dos-pasos `esAdministrador()` (solo usado para recordar el equipo 30 días) incluye el perfil con serviceId `jefatura-division-apoyo`. No le da ningún otro permiso de admin.

### 2026-12-04 — Claude (2FA: admins recuerdan el equipo 30 días)
- Decisión del usuario: a los admins se les pide el código una vez cada 30 días por equipo (no se quitó la 2FA).
- /api/dos-pasos: tras `verificar`/`confirmar` correcto, si es admin devuelve `recordar` (token aleatorio); en `dosPasos/{uid}.recordados` se guarda solo su hash sha256 -> vencimiento. Nueva acción `recordado` (dispositivo) devuelve el token mfa si sigue vigente.
- Cliente: localStorage `pulso.dosPasos.equipo.<uid>`; useDosPasosPendiente prueba el equipo recordado antes de mostrar la pantalla del código.
- Quitar/desactivar/cambiar de celular borra el documento y con él los equipos recordados. Sin cambios en reglas de Firestore.

### 2026-12-02 — Claude (navidad: arreglo, personajes no aparecían)
- Cambio: el minificador CSS (Lightning CSS) convierte `animation: 16s ease-in-out infinite` (shorthand sin nombre) en `animation: none`, así que el duende y Santa quedaban escondidos. Se usan longhands (animation-duration/-timing-function/-iteration-count). Además se fijan keyframes intermedios para que no se inclinen poco a poco antes del "plaf".
- Aviso: en globals.css no usar el shorthand `animation:` sin nombre cuando el nombre se pone en otra regla.
- Archivos: src/app/globals.css.

### 2026-12-02 — Claude (navidad: guerra de bolas de nieve)
- Cambio: en el encabezado, ciclo de 16 s: sube el duende y saluda, sube Santa y saluda, el duende le lanza una bola de nieve (plaf en la cara de Santa), Santa responde, y se esconden. Todo CSS (transform/opacity); con "reducir movimiento" quedan quietos y sin bolas.
- Archivos: src/components/personajes-navidad.tsx, src/app/globals.css (bloque .pulso-hero-*).

### 2026-12-02 — Claude (navidad: duende y Santa animados)
- Cambio: duende y Santa suben desde el borde inferior del saludo, saludan con la mano y se esconden, por turnos (ciclo 12 s, solo transform). Duende con gorrito verde. Con "reducir movimiento" quedan quietos asomados. El usuario pidió el Grinch original: se mantiene el duende original (derechos de autor).
- Archivos: src/components/personajes-navidad.tsx, src/app/globals.css.

### 2026-12-02 — Claude (navidad: duende y Santa en el encabezado)
- Cambio: el usuario eligió (maqueta B) un duende verde gruñón ORIGINAL y Santa asomándose desde el borde inferior de la tarjeta del saludo (.pulso-hero), para todos los usuarios, solo en temporada y en pantallas ≥1280px. Se quitó la ramita de pino de la esquina. Gorrito de la inicial y del logo sin cambios. No usar el Grinch real (derechos de autor).
- Archivos: src/components/personajes-navidad.tsx (nuevo), src/app/page.tsx (en .pulso-hero), src/components/decoracion-navidena.tsx, src/app/globals.css.

### 2026-12-02 — Claude (acuerdo del organigrama junto a la leyenda)
- Cambio: la placa «Acuerdo N.° 47» sale del mapa (ya no va junto a Dirección) y queda fija arriba del recuadro «Áreas», a pedido del usuario. El botón del encabezado se mantiene.
- Archivos: src/components/organigrama-hnes.tsx.

### 2026-12-02 — Claude (acuerdo firmado en el organigrama)
- Cambio: el organigrama muestra el Acuerdo N.° 47 de Dirección (Dra. Laura Estela Miranda Iraheta) como hoja oficial redibujada con la firma y el sello originales, y botón para ver el escaneo. Se abre desde el botón «Acuerdo N.° 47» del encabezado y desde una placa junto a Dirección en el mapa. Opción elegida por el usuario.
- Archivos: src/components/organigrama-hnes.tsx (HojaAcuerdo, placa), src/lib/organigrama-hnes.ts (ACUERDO_ORGANIGRAMA), public/organigrama/firma-sello.png y acuerdo-47.jpg.
- Notas: las imágenes en public/ son accesibles sin iniciar sesión (repo público); el usuario lo sabía al elegir.

### 2026-12-02 — Claude (organigrama institucional)
- Cambio: nuevo menú «Organigrama institucional» (grupo Gestión), visible para TODAS las cuentas sin importar rol ni permisos (también MINSAL). Redibuja el organigrama oficial del HNES 2025 (Acuerdo N.° 47, vigente 01/02/2025) como mapa navegable: arrastrar, zoom con rueda/pellizco, minimapa, ramas que se abren y cierran, búsqueda, panel de detalle y vista «Índice» en lista. Respeta modo claro/oscuro.
- Archivos: src/lib/organigrama-hnes.ts (datos del árbol; para actualizar el organigrama se edita solo este archivo), src/components/organigrama-hnes.tsx (mapa, estilos propios en clase .orgh), src/app/page.tsx (ítem panel-organigrama y carga con next/dynamic), src/components/iconos.tsx (ícono).
- Notas: el PDF fuente está en la PC del usuario (carpeta «Organigrama HNES»); no se subió al repo.

### 2026-12-01 — Claude (gorrito navideño espejado)
- Cambio: el gorrito (logo del menú y saludo) se espejó para que la punta con el pompón caiga hacia la izquierda, a pedido del usuario.
- Archivos: src/components/logo-hospital-menu.tsx.

### 2026-12-01 — Claude (gorrito navideño en la inicial del saludo)
- Cambio: en el encabezado ("Buenas tardes, Nombre") la primera letra del nombre lleva el mismo gorrito navideño, solo del 1 dic al 6 ene. Se mantiene el del logo del menú.
- Archivos: src/components/logo-hospital-menu.tsx (NombreConGorrito, useTemporadaNavidena), src/app/page.tsx (h1 .hero-name).

### 2026-12-01 — Claude (logo del hospital en el menú lateral + gorrito navideño)
- Cambio: el texto "Hospital Nacional / El Salvador" arriba del menú lateral se reemplazó por el logo oficial (azul en modo claro, blanco en oscuro). Del 1 dic al 6 ene (hora El Salvador) lleva un gorrito navideño sutil sobre la "H"; se quita solo.
- Archivos: src/components/logo-hospital-menu.tsx (nuevo), public/menu/hnes.png y hnes-blanco.png (recortes de public/poa/), src/app/page.tsx, src/components/decoracion-navidena.tsx (exporta enTemporadaNavidena).

### 2026-12-01 — Claude (fondo del modo claro un tono más oscuro)
- Cambio: en modo claro el fondo de la pantalla (detrás de las tarjetas) baja un tono (#e9edf3→#e3e8ef pasa a #dfe5ed→#d8dfe9) para dar más contraste con las tarjetas. Tarjetas y modo oscuro sin cambios.
- Archivos: `src/app/globals.css` (capa "MODO CLARO · AZUL PULSO").

### 2026-12-01 — Claude (navidad: menos nieve)
- Cambio: a pedido del usuario, menos copos para no saturar: 10 en PC (5 en móvil) en vez de 21, y caen un poco más despacio.
- Archivos: src/components/decoracion-navidena.tsx.

### 2026-12-01 — Claude (navidad: copos visibles en modo claro)
- Cambio: en modo claro los copos ❄ son azul PULSO sólido, trazo más grueso y con un contorno blanco fino para que se vean sobre el fondo y sobre las tarjetas azules. Modo oscuro sin cambios (halo transparente).
- Archivos: src/components/decoracion-navidena.tsx (CopoSvg con halo), src/app/globals.css (variables --nav-*).

### 2026-12-01 — Claude (navidad: ramita de pino)
- Cambio: el usuario eligió una ramita de pino pequeña (esquina superior derecha, 3 esferitas que se mecen) además de la nieve y copos ❄. Sin clics; con "reducir movimiento" se queda quieta y sin nieve.
- Archivos: src/components/decoracion-navidena.tsx (RamitaPino), src/app/globals.css (bloque navidad al final).

### 2026-12-01 — Claude (navidad: sin focos, con copos ❄)
- Cambio: a pedido del usuario se quitó la guirnalda de focos de arriba; ahora solo nieve: puntitos + copos con forma (SVG de 6 brazos) que caen girando despacio. Mismas fechas (1/12–6/1) y mismas protecciones.
- Archivos: src/components/decoracion-navidena.tsx, src/app/globals.css (bloque navidad al final).

### 2026-12-01 — Claude (decoración navideña sutil)
- Cambio: guirnalda de lucecitas en el borde superior y nieve ligera (16 copos, 8 en móvil) para todos los usuarios; colores en armonía con el modo claro (#dfe5ed) y el oscuro azul. Se enciende sola del 1/12 al 6/1 (America/El_Salvador) y se apaga sola. Sin clics (pointer-events none), z-index 45 (debajo de modales), solo anima transform/opacity; se quita con "reducir movimiento" y al imprimir.
- Archivos: src/components/decoracion-navidena.tsx (nuevo), src/app/layout.tsx, src/app/globals.css (bloque al final).
- Notas: para cambiar fechas, editar `enTemporadaNavidena`. Para quitarla antes, borrar `<DecoracionNavidena />` del layout.

### 2026-12-01 — Claude (mismos permisos para todos los admins)
- Regla del usuario: hcardoza.admin es el admin mayor, pero todos los admins tienen sus mismos permisos.
- `permiteResetAdmin`: cualquier admin (identidadesProtegidas) con sesión 2FA verificada resetea la clave de otro admin; nunca la propia ni la de la cuenta principal.
- Admins fijos de SUPERVISOR_ACCOUNTS (ffuentes, amontes, rcenteno, jcmiranda) ahora cargan la lista de Usuarios (antes `clearAdminUsersState`).
- Se mantienen SOLO para admins de ESDOMED (decisión del usuario): Personal desvinculado y bandeja de memos ESDOMED (ESDOMED_ADMIN_EMAILS / adminEsdomed()).

### 2026-12-01 — Claude (Horas para admins fijos: ffuentes, amontes, rcenteno, jcmiranda)
- Causa: buildSupervisorProfile/ensureSupervisorProfile ponían `mustChangePassword: true` en cada login; `puedeLeerNomina` (horas-permisos) rechaza esa marca, así que /api/horas/plantillas daba 403 y esas cuentas admin no veían ni digitaban Horas de nadie.
- Ahora las cuentas de SUPERVISOR_ACCOUNTS con admin:true quedan con `mustChangePassword: false` (perfil en código y en Firestore). Supervisores normales sin cambio.

### 2026-12-01 — Claude (reset de clave para cuentas admin)
- permisos-cuentas: `permiteResetAdmin` — SOLO hcardoza.admin (o NEXT_PUBLIC_ADMIN_EMAIL), con sesión verificada en dos pasos (`mfa:true`), puede resetear la clave de otra cuenta admin (caso: Denys/dalvarez olvidó su clave).
- /api/admin/reset-password acepta ese caso; page.tsx habilita «Reset clave» para admins solo a hcardoza.admin.
- Modal «Cambiar contraseña»: solo bloquea la cuenta admin principal; los demás admins pueden cambiar su clave temporal. La 2FA de la cuenta no se toca.

### 2026-12-01 — Claude (reinicio forzado de 2FA para ffuentes)
- Cambio: `/api/dos-pasos` tiene `REINICIOS_FORZADOS` (usuario -> fecha UTC): si la verificación de esa cuenta se activó antes de la fecha, se borra al consultar y la persona vuelve a ver el QR. Agregado ffuentes (Flor) con 13:57 UTC porque no podía pasar el código. Se puede quitar la entrada cuando ella ya la haya reactivado.
- Archivos: `src/app/api/dos-pasos/route.ts`. Corrección: el reinicio solo borra una verificación ACTIVA (antes borraba también la activación en curso y daba «Vuelva a empezar la activación»).

### 2026-12-01 — Claude (cierre por inactividad: 8 horas para administradores)
- Cambio: administradores (isAdmin, y el admin en modo verificación) se cierran tras 8 horas sin actividad; el resto sigue con 4 horas. El límite se guarda en localStorage (`pulso.limiteInactividad`) para aplicarlo antes de que cargue el perfil. Aviso y mensaje muestran las horas reales.
- Archivos: `src/lib/borradores.ts` (INACTIVIDAD_ADMIN_MS, leer/escribirLimiteInactividad), `src/app/page.tsx`.

### 2026-11-30 — Claude (cierre por inactividad: 4 horas)
- Cambio: a pedido del usuario, por la nueva verificación en dos pasos, el cierre automático de sesión pasa de 1 h 30 min a **4 horas sin actividad**. El aviso «¿Sigue ahí?» sigue saliendo 2 min antes y se guarda todo igual que antes.
- Archivos: `src/lib/borradores.ts` (`INACTIVIDAD_MS`), `src/app/page.tsx` (textos del aviso y del mensaje al cerrar).

### 2026-11-30 — Claude (manuales de uso: filtro más estricto)
- Cambio: pedido del usuario, que nadie vea manuales de lo que no tiene. Bandeja de memos → solo cuentas con `bandejaMemos` (admins ESDOMED, C.E., SIS), ya no todo admin; manuales de hospitales → solo admins de ESDOMED. En modo verificación se ve lo de la cuenta mirada.
- Archivos: `src/components/manuales-uso.tsx`, `src/app/page.tsx`.

### 2026-11-30 — Claude (menú «Manuales de uso»)
- Cambio: nueva opción del menú lateral (grupo Gestión) que abre una ventana con los manuales de PULSO. Los archivos están en `public/manuales/` (PDF + video MP4), fuera del bundle; la ventana (`src/components/manuales-uso.tsx`) se carga con `next/dynamic` solo al abrirla y el video usa `preload="none"`. Cada perfil ve lo suyo: todos → dos pasos (PDF + video) y manual general; memos C.E. → admins y `esJefaturaCEPerfil`; bandeja → admins y quien tiene `bandejaMemos`; manuales de hospitales → solo admins.
- Archivos: `src/components/manuales-uso.tsx`, `src/app/page.tsx`, `src/components/iconos.tsx`, `public/manuales/*`, `src/lib/changelog.ts`.
- Notas: para sumar un manual, copiar el archivo a `public/manuales/` y agregar una entrada en `MANUALES` con su `para`.

### 2026-11-30 — Claude (verificación en dos pasos OBLIGATORIA para todas las cuentas)
- Cambio: decisión del usuario: todas las cuentas deben tenerla. Quien entra sin tenerla activa ve una pantalla que no se puede cerrar (DosPasosModal obligatorio, z-160) con el QR; aparece después del cambio de clave obligatorio. No aplica en modo verificación (ghost). En el menú, «Desactivar» pasa a «Cambiar de celular» (pide el código actual y abre de inmediato el registro del nuevo).
- Archivos: `src/components/verificacion-dos-pasos.tsx`, `src/app/page.tsx`.
- Notas: si /api/dos-pasos no responde, no se bloquea a nadie (falla abierto). Falta paso 5: reglas que exijan `request.auth.token.mfa == true`.

### 2026-11-30 — Claude (verificación en dos pasos, fase opcional)
- Cambio: 2FA con app de códigos (TOTP, Google/Microsoft Authenticator), programada en PULSO porque Firebase está en plan Spark (sin Identity Platform). Menú «Verificación en dos pasos» (QR, confirmar, desactivar con código); quien la activa ve una pantalla de código tras la contraseña; en Usuarios, chip «Dos pasos ✓» con «Quitar» (admin/supervisor) para celular perdido. Por ahora es OPCIONAL: nadie está obligado.
- Cómo funciona: `/api/dos-pasos` guarda la clave en la colección `dosPasos/{uid}` (sin regla = nadie la lee desde el cliente; solo Admin SDK). Al verificar el código, el servidor entrega un custom token con `{ mfa: true }` y el cliente vuelve a entrar con él (mismo uid): esa sesión lleva `request.auth.token.mfa == true`. 5 fallos = bloqueo 10 min; un código no sirve dos veces. Marca `serviceUsers.dosPasos`.
- Archivos: `src/lib/dos-pasos-servidor.ts`, `src/app/api/dos-pasos/route.ts`, `src/components/verificacion-dos-pasos.tsx`, `src/app/page.tsx`, dependencia `qrcode`.
- Notas: la pantalla del código es solo de interfaz. Para EXIGIRLA de verdad falta (fase siguiente, con autorización del usuario) que las reglas pidan `request.auth.token.mfa == true` a las cuentas obligadas. No borrar la colección `dosPasos`.

### 2026-11-27 — Claude (encabezado del memo más claro)
- memos-esdomed.tsx: el editor del encabezado ya no usa chips de tipo en cada bloque. Cada sección muestra su título en color (PARA, DE, CC., A TRAVÉS DE, VÍA) con una línea de ayuda, columnas «Nombre / Cargo», un select «Es …» para cambiar el tipo, «↑ Subir / ↓ Bajar / Quitar», botones «Agregar sección» (A TRAVÉS DE/VÍA se insertan antes de DE) y la vista previa en vivo «Así se verá el encabezado». El modelo de datos (bloques) no cambió.

### 2026-11-26 — Claude (directorio sin nombres de memos de ESDOMED)
- El directorio de sugerencias (memoDirectorio) ya no toma nombres de los memos de ESDOMED/Planificación (esdomedMemos), solo de cuentas de PULSO, personas fijas y memos de C.E. Requisito del usuario: C.E. (jefatura, asistente, Dr. Cartagena) no ve nada de los memos de ESDOMED ni de Planificación.

### 2026-11-26 — Claude (memos de C.E. visibles en modo verificación)
- page.tsx: `esJefaturaCEPerfil` (sin ghostUid) decide el menú Memorándums y la bandeja; `esJefaturaCE` (= perfil y no ghost) sigue decidiendo firmar/enviar. En modo verificación el admin ve el menú de la cuenta (p. ej. Dr. Cartagena) y la bandeja en solo lectura.

### 2026-11-26 — Claude (eliminar memos desde la bandeja)
- Botón «Eliminar» en la Bandeja de memos (solo admins de ESDOMED, no en modo verificación): borra todas las copias del memo en memosInternos (mismo codigo y mismo remitente) y el memo guardado del área que lo envió. Reglas: memosInternos `allow delete: if adminEsdomed();` (antes false). El usuario debe publicarlas. Emulador 63/63.

### 2026-11-26 — Claude (bandeja de memos por partes)
- Bandeja de memos (bandeja-memos.tsx): en vivo solo carga los últimos 3 meses (campo nuevo `mes` "AAAA-MM", hora El Salvador, que se pone al enviar) y lo pendiente (`leido == false` / `recibido == false`; ahora se crea con `recibido: false`). «Ver anteriores» trae todo con getDocs. Solo igualdades: no pide índices compuestos ni cambia reglas. Emulador 58/58.

### 2026-11-26 — Claude (acceso de memos C.E. para cualquier cuenta)
- v1986.539. El acceso «Memorándums de Consulta Externa» (menuGrants 'panel-memos-consulta-externa') ya no exige division 'consulta-externa': sirve para una cuenta de servicio (p. ej. el Dr. Cartagena, de asesores-de-medicamentos, que además conserva Horas). Cambió esJefaturaCE en page.tsx y en firestore.rules (el usuario debe publicar las reglas).
- Emulador: 53/53 OK (cuenta de servicio con el acceso escribe y envía; sin el acceso, no).

### 2026-11-26 — Claude (sugerencias de nombres en el encabezado de los memos)
- Cambio: en PARA/DE/CC/VÍA de los memos (ESDOMED, Planificación, C.E.), al escribir salen sugerencias con nombre y cargo; al elegir se llenan los dos. Fuentes: remitentes fijos, personas de memos guardados y cuentas de PULSO. Un admin, al abrir Memorándums, publica `memoDirectorio/personas` (solo nombre y cargo) para que la Jefatura de C.E. tenga la lista sin leer serviceUsers.
- Archivos: `src/lib/directorio-memos.ts`, `src/components/persona-autocompletar.tsx` (nuevos), `src/components/memos-esdomed.tsx`, `src/app/page.tsx` (prop esAdmin), `firestore.rules` (memoDirectorio).
- Notas: el usuario debe publicar las reglas (match /memoDirectorio).

### 2026-11-26 — Claude (Asistente administrativo de Consulta Externa)
- Cambio: en el registro, bajo «Jefatura de Consulta Externa», nueva opción «Asistente administrativo de Consulta Externa» (division de solicitud `consulta-externa-asist`; al aprobar queda division `consulta-externa`, serviceName = ese nombre). Mismos permisos que la jefatura: monitoreo y redactar, sellar y enviar memos de C.E. (`esJefaturaCE` en cliente y reglas acepta ese serviceName).
- Archivos: `src/app/page.tsx`, `src/lib/memos-internos.ts`, `firestore.rules`.
- Notas: el usuario debe publicar la función `esJefaturaCE()` de las reglas.

### 2026-11-26 — Claude (diálogo propio para eliminar/enviar memos)
- Cambio: en Memorándums (ESDOMED, Planificación, Consulta Externa) los `window.confirm` (eliminar, enviar, descartar cambios) se reemplazaron por un diálogo con el diseño de PULSO. Nuevo hook reutilizable `useConfirmar(isLight)`.
- Archivos: `src/components/dialogo-confirmar.tsx` (nuevo), `src/components/memos-esdomed.tsx`.

### 2026-11-26 — Claude (recuadro del sello solo al tocarlo)
- Cambio: en la vista previa y en «Acomodar firma y sello», el recuadro punteado y el círculo de giro solo se ven al tocar el sello; al tocar fuera desaparecen (nunca salen en PDF/Word).
- Archivos: `src/components/vista-sello.tsx`, `src/components/ajuste-sello.tsx`.

### 2026-11-26 — Claude (bandeja SIS en modo verificación)
- Cambio: la «Bandeja de memos» de la cuenta SIS también aparece cuando el admin la ve en modo verificación, en solo lectura (no marca leído ni confirma recibido).
- Archivos: `src/app/page.tsx`, `src/components/bandeja-memos.tsx`.

### 2026-11-26 — Claude (permisos de memos en la ventana Permisos)
- Cambio: en Usuarios > Permisos, el ítem «Memorándums» ya no es solo admin: trae interruptores para `panel-memos-sis` (bandeja Dra. Gil) y `panel-memos-consulta-externa`.
- Archivos: `src/app/page.tsx`.

### 2026-11-26 — Claude (bandeja de la Dra. Gil bajo Documentos)
- Cambio: «Bandeja de memos» de la cuenta SIS (acceso `panel-memos-sis`) sale en el grupo Documentos del menú.
- Archivos: `src/app/page.tsx` (grupoMenuLateral).

### 2026-11-26 — Claude (sello en la vista previa y sello de C.E. para ESDOMED)
- Cambio: «Vista previa» abre el memo completo (hojas renderizadas con pdfjs-dist) y la firma y sello se arrastra/gira/redimensiona encima, en cualquier hoja (p. ej. a la par del nombre en DE:). Modo libre en `selloAjuste` (`pagina>=1`, `x/y` = centro en mm); `pagina 0` = lugar de siempre. PDF dibuja el sello al final en su hoja; Word lo ancla a la página. Además, los admins de ESDOMED pueden cargar/usar la firma y sello de Consulta Externa (enviar como C.E. sigue siendo solo de la jefatura).
- Archivos: `src/components/vista-sello.tsx` (nuevo), `src/lib/memo-esdomed.ts`, `src/components/memos-esdomed.tsx`, `src/components/ajuste-sello.tsx`, `src/app/page.tsx`, `firestore.rules` (memoSellos), `public/pdfjs/pdf.worker.min.mjs`.
- Notas: el usuario debe publicar el bloque memoSellos de las reglas.

### 2026-11-26 — Claude (acuse de recibido de memos)
- Cambio: en la Bandeja de memos, quien recibe (ESDOMED, Consulta Externa o la Dra. Gil) abre el memo y toca «Confirmar recibido»; queda `recibido`, `recibidoAt` (hora del servidor), `recibidoPor/recibidoPorNombre`. Quien envió lo ve en Enviados («✓ Recibido 26/11/2026, 3:05 p. m.», hora de El Salvador) y le sale un aviso. Reglas: solo el destinatario, una vez, con `recibidoAt == request.time`.
- Archivos: `src/components/bandeja-memos.tsx`, `src/lib/memos-internos.ts`, `src/app/page.tsx` (escucha de acuses), `firestore.rules`.

### 2026-11-26 — Claude (mover, girar y agrandar la firma y sello)
- Cambio: con «Firmar y sellar» marcado, el editor muestra «Acomodar firma y sello»: un dibujo a escala (mm) del final del memo donde el sello se arrastra con el mouse, se gira con la manija o la barra y se cambia de tamaño. Se guarda en el memo (`selloAjuste: {dx, dy, rot, escala}`) y se respeta en PDF, Word y en lo enviado. El giro se aplica dibujando la imagen girada en un canvas (`prepararSelloListo`); en Word el sello va flotante (`wp:anchor`) sobre un párrafo del alto del sello.
- Archivos: `src/components/ajuste-sello.tsx` (nuevo), `src/components/memos-esdomed.tsx`, `src/lib/memo-esdomed.ts`.

### 2026-11-26 — Claude (botón de firma y sello junto a «Firmar y sellar»)
- Cambio: el botón «Cargar/Cambiar firma y sello» y la miniatura también aparecen debajo de la casilla «Firmar y sellar» en el editor del memo (el usuario no veía el de arriba).
- Archivos: `src/components/memos-esdomed.tsx`.

### 2026-11-26 — Claude (Consulta Externa visible para admins y copia a la Dra. Gil)
- Cambio: Memorándums > Consulta Externa ahora también aparece para los administradores, junto a ESDOMED y Planificación (ven y editan; firmar/enviar con el sello de C.E. solo la jefatura). La Dra. Katherinne Gil (Médico Implementador del SIS) recibe copia en su propia bandeja de los memos de ESDOMED o C.E. que la nombran en el encabezado (`memoNombraGil`); al enviar se eligen los destinatarios. Su cuenta necesita el acceso «Bandeja de memos: Dra. Katherinne Gil (SIS)» (`panel-memos-sis`) en Usuarios.
- Firestore: `consultaExternaMemos` también para `adminPoa()`; `memosInternos` admite `para == 'sis'` (`bandejaSis()`). Probadas con el emulador.
- Archivos: `src/lib/memos-internos.ts`, `src/components/memos-esdomed.tsx`, `src/components/bandeja-memos.tsx`, `src/app/page.tsx` (GRANTABLE_MENUS, menú, bandeja sis), `firestore.rules`.

### 2026-11-26 — Claude (Consulta Externa: perfiles y memos firmados por PULSO)
- Cambio: registro con «Jefatura de Consulta Externa» y «Subjefatura de Consulta Externa» (cuentas de división `consulta-externa`, ven Monitoreo general con PERC/SEPS/Horas de sus 4 consultas); en esa división las opciones de servicio se leen «Jefe de Oncología…» y «Encargado de área — Oncología…». Memorándums > Consulta Externa (solo la jefatura) con número «N.º 2026-HNES-CEX-06». Firma y sello digital por área (ESDOMED y C.E.) que se agrega al final del PDF/Word con «Firmar y sellar». Botón «Enviar a …» y Memorándums > Bandeja de memos (recibidos/enviados, leído), con aviso tipo WhatsApp al llegar uno.
- Firestore: `consultaExternaMemos` (solo jefatura C.E.), `memoSellos/{esdomed|consulta-externa}` (solo su dueño), `memosInternos` (cada lado lee lo suyo; quien recibe solo marca leído; nadie borra). La jefatura se reconoce por `division == consulta-externa` y `serviceName == "Jefatura de Consulta Externa"` o el acceso `panel-memos-consulta-externa`. ESDOMED = `adminEsdomed()`.
- Archivos: `src/lib/memo-esdomed.ts` (área consulta-externa, `sellado`, sello en PDF/Word, `memoNumeroTexto`), `src/lib/memos-internos.ts` (nuevo), `src/components/bandeja-memos.tsx` (nuevo), `src/components/memos-esdomed.tsx` (colección por área, cargar sello, enviar), `src/app/page.tsx` (registro, menú, escucha de no leídos), `firestore.rules`/`firestore-rules.txt` (regla 18, probadas con el emulador).
- Notas: las imágenes de firma NO están en el repo (es público); cada área las sube desde la app. Hay que publicar las reglas a mano.

### 2026-11-25 — Claude (carga en vivo solo de lo reciente: solicitudes, tickets y reaperturas)
- Cambio: antes se escuchaban EN VIVO las colecciones completas `captureRequests`, `supportTickets` y `captureOverrides`, y crecían cada mes. Ahora:
  - Solicitudes de habilitación: en vivo `periodId >= (mes en cierre − 2)` más `status == "pending"` de cualquier mes. Los avisos (nueva solicitud / tu solicitud fue resuelta) salen solo de la escucha de lo reciente.
  - Tickets de soporte: en vivo `createdAt >=` inicio de (mes en cierre − 2) más `status in ["pendiente","en_revision"]`.
  - Reaperturas/cierres manuales: en vivo `periodId in [...]` con los últimos 3 meses, el mes del PERC/Horas, el de SEPS y el del panel de habilitación (se re-suscribe al cambiar de mes en el panel).
  - Botón «Ver anteriores» en la bandeja de solicitudes y en la de tickets: trae la colección completa una vez (no se borra nada).
  - El contador de solicitudes por servicio («llegadas tarde») usa `getCountFromServer` por servicio, para seguir contando toda la historia.
- Índices: no hacen falta índices compuestos (todas las consultas son de un solo campo); no hay que desplegar nada en Firebase.
- Archivos: `src/app/page.tsx` (`toRequest`/`toTicket`/`periodoMenos`/`MESES_EN_VIVO` a nivel de módulo; efectos de las 3 escuchas; `verSolicitudesAnteriores`, `verTicketsAnteriores`, `solicitudesPorServicio`).
- Notas: para cambiar cuántos meses se escuchan, `MESES_EN_VIVO`.

### 2026-11-25 — Claude (la clave temporal también va por correo con Brevo)
- Cambio: el reseteo individual, el reseteo masivo y la creación de la cuenta de un servicio ahora envían la clave temporal por correo (Brevo, remitente MAIL_FROM) al correo de contacto del perfil (`contactEmail` o `email`). La ventana «Claves temporales» queda solo de respaldo y dice a quién se envió, o que hay que entregarla a mano si no hay correo o falló.
- Archivos: `src/lib/correo-clave.ts` (nuevo: correo «Su contraseña fue restablecida»), `src/app/api/admin/reset-password/route.ts` (envía y devuelve `sent/to/reason`; masivo devuelve `enviados` y por cuenta `enviado/correo/motivo`; `maxDuration = 300`), `src/app/page.tsx` (handleAdminSendReset, handleResetAllServices, handleAdminCreateUser usa `notifySignupDecision`).
- Notas: Brevo Free permite 300 correos al día; un reseteo masivo de todos los servicios consume uno por cuenta.

### 2026-11-25 — Claude (clave temporal aleatoria, ya no 123456)
- Cambio: a pedido del usuario, la clave temporal ya no es fija. Cada cuenta nueva (servicio, jefes, división, departamento, MINSAL, comité, dirección), cada reseteo (individual y masivo) y cada recuperación de acceso recibe una clave **aleatoria y distinta de 12 caracteres** (mayúsculas, minúsculas y números, sin 0/O/o ni 1/l/I), generada con `crypto.getRandomValues`. Se sigue obligando a cambiarla al entrar (`mustChangePassword`).
- La clave no se guarda en Firestore ni se escribe en logs: el servidor la devuelve solo al admin que hizo la acción, que la ve en una ventana nueva «Claves temporales» (Copiar; en el reseteo masivo, «Descargar lista» en CSV). En recuperación de acceso, si el correo salió por Brevo, el admin no la ve; si no salió, aparece la ventana para entregarla a mano. Las aprobaciones de registro la envían por correo y además la muestran.
- Al crear su contraseña personal, se rechaza 123456 y la misma clave con la que entró.
- Archivos: `src/lib/clave-temporal.ts` (nuevo), `src/app/api/admin/reset-password/route.ts` (masivo devuelve `cuentas: [{usuario, nombre, clave}]` en vez de `password`), `src/app/api/admin/recover-access/route.ts`, `src/app/api/admin/send-account-email/route.ts`, `src/app/page.tsx` (`mostrarClaves`, modal «Claves temporales recién generadas», textos sin 123456), `.env.example` (se quitó `NEXT_PUBLIC_DEFAULT_TEMP_PASSWORD`, ya no se usa).
- Notas: no volver a poner una clave fija en el código: el repo es público. Usar `generarClaveTemporal()`.

### 2026-11-23 — Claude (cierre de sesión por inactividad)
- Cambio: a pedido del usuario, la sesión se cierra sola tras **1 h 30 min sin actividad** (mouse, teclado, toque, scroll), aunque la pestaña siga abierta. 2 min antes sale el aviso «¿Sigue ahí?» con cuenta regresiva y botón «Seguir en PULSO». La última actividad vive en localStorage (`pulso.ultimaActividad`): varias pestañas cuentan juntas y, si el navegador estuvo cerrado más de 1 h 30 min, al abrirlo se pide entrar de nuevo.
- Antes de cerrar se guarda todo: autoguardado de PERC/SEPS/Horas/CEC (`guardarPendientesYa`), POA (`handleSavePoa`) y control de documentos (`handleSaveDocs`) si tenían cambios; tope de 8 s (sin red queda en la caché de Firestore). Se recuerda la pantalla abierta y al volver a entrar se abre ahí (`pulso.volverA`, por uid).
- Memos y Personal desvinculado guardan borrador local por usuario mientras se escribe (`pulso.borrador.<usuario>.*`) y lo recuperan al volver con un aviso; se borra al guardar, cancelar o cerrar el memo.
- Archivos: `src/lib/borradores.ts` (nuevo), `src/app/page.tsx` (bloque «CIERRE POR INACTIVIDAD», handleSubmit, aviso modal), `src/components/memos-esdomed.tsx`, `src/components/personal-desvinculado.tsx`.
- Notas: el tiempo se cambia en `INACTIVIDAD_MS` / `AVISO_INACTIVIDAD_MS` de `src/lib/borradores.ts`.

### 2026-11-20 — Claude (mes cerrado = cerrado, por auditoría)
- Pedido del usuario: lo que quedó cerrado no lo modifica nadie, en todos los servicios. **Los administradores quedan SIN bloqueo** (decisión del usuario); supervisores y servicios sí.
- Reglas (`firestore.rules`, punto 17): SEPS ya tiene cierre en el servidor (antes no tenía ninguno): documentos `AAAA-MM__servicio` y pruebas `LABAAAAMM__laboratorio-clinico` usan `horasCierre` (5to día hábil, 2:30 p. m.) con la misma reapertura de 24 h (`captureOverrides`, módulo `sesps`). El id del documento debe coincidir con `periodId` + `serviceId`. Las pruebas de Laboratorio guardan `periodoMes` ("AAAA-MM"), que la regla exige. En PERC, Horas y SEPS, un mes anterior al mes pasado sin `captureWindows/{mes}` también queda cerrado (antes quedaba abierto para siempre). GASTOS/DEPRE y demás documentos de `sepsTabulators` siguen igual.
- App: Laboratorio solo deja guardar pruebas del mes con la captura SEPS abierta (antes se podía elegir cualquier mes).
- Probado con el emulador de Firestore: 17 casos (mes abierto, cerrado por hora, viejo sin ventana, reapertura, admins, Laboratorio, PERC y Horas).
- **Las reglas NO se publican solas**: el usuario debe pegarlas en Firebase Console > Firestore > Reglas > Publicar.
- Archivos: `firestore.rules`, `src/app/page.tsx` (handleSaveLabTest).

### 2026-11-20 — Claude (publica el ajuste de ChatGPT: confirmar entrega SEPS en Laboratorio)
- Cambio: ChatGPT lo dejó sin subir en la PC del usuario sobre una copia vieja (5 commits atrás); Claude lo revisó y lo aplicó sobre master. Laboratorio ya puede «Confirmar entrega»: guardar una prueba deja el mes `YYYY-MM__laboratorio-clinico` en `borrador` y confirmar lo marca `entregado` con `laboratorioConDatos: true` (sus datos viven en `LAB{AAAAMM}__laboratorio-clinico`). `sepsEntregado` acepta ese campo. Monitoreo y Tendencias no cuentan como entregado lo que aún no confirmó el servidor (`hasPendingWrites`).
- Ajuste de Claude: corregir una prueba en un mes ya entregado NO lo devuelve a "En digitación".
- También: plantillas privadas de Horas para los 4 servicios de Consulta Externa (lista vacía); faltaban y `/api/horas/plantillas` no las encontraba (la prueba del catálogo fallaba).
- Se descartaron los textos del asistente (ya eliminado en master).
- Archivos: `src/app/page.tsx`, `src/lib/entregas.ts`, `src/lib/horas-plantillas-privadas.ts`, `scripts/verificar-captura.mjs`.
- Notas para ChatGPT: la copia local del usuario tiene estos cambios sin commitear y cambios de fin de línea (CRLF) en 9 archivos; descartarlos y hacer `git pull origin master`. No subir `.claude/settings.local.json`.

### 2026-11-20 — Claude (Consulta Externa fuera del avance)
- Cambio: a pedido del usuario, los 4 servicios de Consulta Externa se ven en Monitoreo pero NO cuentan en ningún porcentaje (Monitoreo, Avance por módulo, Tendencias, barra de avance del inicio, contador por división) ni reciben recordatorios. En la tarjeta salen sin tableros y con la etiqueta "Aún no cuenta".
- Cómo: `INICIO_MONITOREO` y `cuentaEnMonitoreo(serviceId, periodId)` en `src/lib/alcance-servicios.ts`. Valor `null` = no cuenta nunca. **Para activarlos, el usuario lo indicará**: poner el primer periodo que cuenta (p. ej. `"2027-01"`). No activarlos por cuenta propia.
- Archivos: `src/lib/alcance-servicios.ts`, `src/app/page.tsx` (fetchPublicDashboard, fallbackDashboardGroups, computeMonitorStats, tarjetas de Monitoreo), `src/app/api/recordatorios/route.ts`.

### 2026-11-20 — Claude
- Cambio: nueva unidad **Consulta Externa** (grupo `consulta-externa`, al mismo nivel que Dirección y las Divisiones) con 4 servicios: Oncología (`ce-oncologia`), Hematología (`ce-hematologia`), Consulta Externa Cardiología (`ce-cardiologia`, renombrado a pedido del usuario) e Infectología (`ce-infectologia`). Cada uno con PERC, SEPS y Horas, todos en blanco: PERC sin filas, SEPS sin tablas, Horas con columna provisional `ADMINISTRACION` y sin personal. También aparece en el registro, el selector de servicios, Monitoreo por división y POA.
- Archivos: `src/lib/tabulator-template.ts`, `src/lib/modules.ts`, `src/lib/alcance-servicios.ts`, `src/lib/horas-templates.ts`, `src/lib/seps-templates.ts`, `src/app/page.tsx` (SERVICE_GROUP_LABELS, SIGNUP_DIVISIONS, POA_TITULO_GRUPO).
- Notas: `ce-cardiologia` es distinto del servicio `cardiologia` (procedimientos ECG/holter, División Médica), que no se tocó. Pendiente del usuario: filas del PERC, tablas del SEPS y centros de costo/personal de Horas de los 4. El Jefe de División Médica NO ve Consulta Externa (es otro grupo).

### 2026-11-19 — Claude
- Cambio: se eliminó por completo el asistente virtual (robot flotante "Asistente PULSO", solo escritorio) a pedido del usuario: nadie lo usaba y ocupaba espacio. Era 100 % local: sin API, sin variables de entorno, sin colecciones Firestore ni dependencias npm. No cambia reglas, roles ni permisos.
- Archivos: borrados `src/lib/assistant-actions.ts` y `src/lib/asistente-faq.ts`; en `src/app/page.tsx` se quitaron imports, estado/funciones del chat, `assistantCtx` y el bloque UI; en `src/app/globals.css` las animaciones `bot-float`, `bot-talk`, `bot-dot`.
- Notas: las funciones que el asistente llamaba (importadores de Excel SEPS/Horas/Insumos, guardar, navegación, tema, soporte, `hasAnyCapturedValue`) se mantienen porque las usa el resto de la app. Se pierde solo el atajo de arrastrar un Excel al chat. No reintroducir imports de esos archivos.

### 2026-11-18 — Claude (vista)
- Cambio: nueva vista aprobada por el usuario (propuesta A–E). Solo apariencia; no cambia lógica, permisos ni plazos.
  - A. Modo claro en la familia azul (#1B3A6B/#2F6FB5): botones Guardar y llenos en azul marino, rótulos de sección en azul (antes dorado), sin brillo violeta, foco y casillas en azul. Se conservan verde/ámbar/rosa como colores de estado. Bloque "MODO CLARO · AZUL PULSO" al final de globals.css.
  - D. `EstadoChip` (ui-basicos.tsx + clases `.estado-*` en globals.css): una sola pastilla de estado. Aplicada en tarjetas de Menús del área, cabecera de PERC y SEPS, y Bloqueado/Habilitado de PERC y Horas. Usar este componente para estados nuevos.
  - B. Menú lateral con rótulos de grupo en escritorio (Monitoreo, Captura, Documentos, Gestión) vía `grupoMenuLateral(id)` en page.tsx, y línea de luz en la opción activa. Renombres: "DOCS-POA/MOF" → "Documentos POA/MOF", "Config/días-hábiles" → "Días hábiles" (también en el modal de Permisos).
  - C. Tabuladores (`.tabulador`): encabezado azul, celda activa con halo azul, ceros tenues, fila bajo el mouse marcada. PERC y Horas (`.tabulador-fijo` + `.tabulador-scroll`) con encabezado fijo dentro de la tabla en escritorio.
  - E. Encabezado (`.pulso-hero`): barra de avance del mes (servicio: tableros entregados; admin/supervisión: servicios que entregaron todo) y aviso ámbar "Cierra hoy a las 2:30 p. m." el último día.
- Archivos: `src/app/globals.css`, `src/app/page.tsx`, `src/components/ui-basicos.tsx`.
- Notas: los estilos nuevos van al final de globals.css; si agregas reglas de modo claro, ponlas después para que no las pise la capa azul.

### 2026-11-18 — Claude
- Cambio: termina la mejora que ChatGPT dejó a medias (no llegó a subirla): criterio único de entrega por módulo en `src/lib/entregas.ts` (`moduloEntregado`, `estadoModulo`, `horasAvance`, `HORAS_UMBRAL_COMPLETO`). Lo usan Monitoreo (tablero público), Tendencias, tarjetas del inicio y `/api/recordatorios`. Antes el correo daba por entregado SEPS/Horas con cualquier guardado.
- SEPS: igual que PERC. Autoguardar deja `estadoEntrega: "borrador"` (En digitación); el botón ahora es **Confirmar entrega** y deja `"entregado"` (exige al menos un dato). Junto al botón se ve el estado en vivo. Documentos viejos sin `estadoEntrega` y con datos siguen contando como entregados.
- Monitoreo: SEPS y Horas también marcan "· En digitación" (servicio que empezó pero no entregó). Horas: en digitación = alguien con horas pero por debajo del 90 %.
- Archivos: `src/lib/entregas.ts` (nuevo), `src/app/page.tsx`, `src/app/api/recordatorios/route.ts`.
- Notas: ChatGPT, tus cambios locales a medias en la PC del usuario (horasAvance duplicado, `labCargado`, `sepsCargado`) quedan reemplazados por esto; el ajuste de `labCargado`/`sepsCargado` (evitar mostrar datos de otro mes mientras carga) NO se incluyó; si lo retomas, hazlo sobre master.

### 2026-11-17 — ChatGPT
- Nómina: las plantillas iniciales con personal y DUI ahora se sirven por `/api/horas/plantillas` tras validar Firebase Auth y el alcance del perfil. El catálogo público solo contiene metadatos. RR. HH. conserva el consolidado; no se le habilita la captura de otros servicios. La ruta necesita la misma configuración de Admin SDK que las rutas administrativas.
- Cuentas: ambos flujos de restablecimiento requieren gestión de usuarios, excluyen destinos administrativos y revocan sesiones al resetear. El login del administrador y de los supervisores predefinidos ahora usa únicamente la contraseña ingresada; ya no crea esas cuentas desde el navegador. Si falta una, aprovisionarla por el canal administrativo.
- Horas: guarda borradores locales por usuario, mes y servicio. Una transacción combina cambios independientes por empleado y celda; ante cambios incompatibles conserva el borrador y pide conciliar. Para hacerlo, descargar la copia Excel (incluye notas), recuperar la versión vigente y aplicar los cambios revisados. Las estaciones deben actualizar PULSO antes de trabajar simultáneamente.
- Calendario: se calcula con hora de El Salvador tanto en pantalla como en recordatorios y publicación del cierre. No cambian los plazos vigentes: PERC cierra a las 14:30 del tercer día hábil; Horas conserva el quinto. La corrección horaria no reescribe por sí sola cierres históricos.
- PERC: autoguardar ya no entrega. Con datos capturados, elegir **Confirmar entrega**; corregir y autoguardar vuelve a dejar en borrador hasta confirmar de nuevo. Monitoreo y recordatorios usan el mismo criterio. Los meses previos sin estado explícito conservan el criterio histórico.
- Verificación reproducible: `npm run build` y `npm run test:captura -- --bundle`. Las pruebas cubren permisos, compatibilidad del historial, conflictos por celda, el cierre agostino en cuatro zonas y ausencia de DUI de plantilla en el JavaScript público. No usan datos de producción para autenticarse ni escribir.
- Prueba operativa pendiente: con cuentas de ensayo, abrir dos navegadores en el mismo tablero, editar celdas iguales y distintas, desconectar y reconectar, confirmar el PERC y verificar el monitoreo; validar el consolidado de RR. HH. y el rechazo del reset de un administrador. No modificar registros hospitalarios para hacer estas pruebas.
- Alcance de privacidad: no se modificaron ni publicaron reglas de Firestore. Los registros históricos de Horas mantienen sus permisos actuales; revisar ese acceso en una tarea separada. Las versiones previas, el historial de Git y las copias locales autorizadas no se borran con esta actualización.

### 2026-11-17 — Claude
- Cambio: se crea este archivo como canal compartido entre Claude y ChatGPT.
- Archivos: `NOTAS-IA.md`
- Notas: ChatGPT, al empezar lee este archivo y PULSO-Handoff.md; anota aquí cada cambio que subas.
