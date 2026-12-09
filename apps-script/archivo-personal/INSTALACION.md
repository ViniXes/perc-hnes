# Archivo digital del personal ESDOMED · Instalación

Documentos del personal (diplomas, certificados, nombramientos…) guardados en **Google Drive** mediante Google Apps Script, con la tipografía (DM Sans), los colores y las gráficas de PULSO. PULSO los muestra en **POA › Archivo digital del personal** (solo administradores) a través de una API, **sin guardar archivos en Firestore**.

```
Navegador (admin PULSO) ──► /api/archivo-personal (Vercel: verifica que sea admin y agrega el token)
                                   │
                                   ▼
                     Apps Script (doPost, exige TOKEN) ──► Hoja de datos + carpetas en Drive
Pantalla propia del Apps Script (doGet, pide CLAVE DE ACCESO) ──┘
```

## 1. Crear el proyecto de Apps Script (5 min)

1. Entre con la cuenta de Google donde quiere guardar los archivos (recomendado: la cuenta institucional de ESDOMED, por ejemplo la del correo de PULSO).
2. Abra <https://script.google.com> › **Nuevo proyecto**. Póngale nombre: `PULSO · Archivo digital del personal`.
3. Borre el contenido de `Código.gs` y pegue el contenido completo de **`Code.gs`**.
4. Menú **+** (Archivos) › **HTML** › nombre **`Index`** (sin .html). Pegue el contenido completo de **`Index.html`**.
5. Guarde (Ctrl + S).

## 2. Configurar (una sola vez)

1. Arriba, en la lista de funciones, elija **`configurar`** y pulse **Ejecutar**.
2. Google pedirá permisos (Drive y Hojas de cálculo): **Revisar permisos** › su cuenta › *Configuración avanzada* › *Ir a PULSO · Archivo digital (no seguro)* › **Permitir**. Es normal: el script es suyo.
3. Abra **Registro de ejecución**. Verá tres datos; cópielos a un lugar seguro:
   - el enlace a la carpeta raíz en Drive (ahí quedan la hoja de datos y una carpeta por persona);
   - la **CLAVE DE ACCESO** (para entrar a la pantalla propia del archivo);
   - el **TOKEN DE API** (solo para Vercel; no lo comparta).

> Si ejecuta `configurar` otra vez no se pierde nada: no cambia lo que ya existe.

## 3. Publicar la web app

1. **Implementar › Nueva implementación** › tipo **Aplicación web**.
2. Descripción: `v1`. **Ejecutar como: Yo**. **Quién tiene acceso: Cualquier persona**.
   (Es necesario para que el servidor de PULSO pueda llamarla. La protección la dan la clave de acceso y el token: sin ellos no se ve nada.)
3. **Implementar** y copie la **URL de la aplicación web** (termina en `/exec`).
4. Abra esa URL, entre con la clave de acceso y agregue a la primera persona para probar.

## 4. Conectar con PULSO (Vercel)

En Vercel › proyecto **perc-hnes** › *Settings* › *Environment Variables*, agregue en los 3 entornos:

| Variable | Valor |
|---|---|
| `ARCHIVO_PERSONAL_URL` | la URL `/exec` del paso 3 |
| `ARCHIVO_PERSONAL_TOKEN` | el TOKEN DE API del paso 2 |

Luego **Deployments › … › Redeploy** del último despliegue para que tome las variables. En PULSO: menú **POA › Archivo digital del personal**.

## 5. Mantenimiento

- **Cambiar el código:** pegue la versión nueva y luego **Implementar › Gestionar implementaciones › ✏️ › Versión: Nueva versión › Implementar**. Así la URL `/exec` no cambia.
- **Cambiar la clave de acceso:** ejecute `cambiarClaveAcceso` y lea la nueva en el registro.
- **Cambiar el token de API** (si se filtró): ejecute `cambiarTokenApi`, actualice `ARCHIVO_PERSONAL_TOKEN` en Vercel y haga *Redeploy*.
- **Limpieza de subidas cortadas (opcional):** *Activadores* › **Añadir activador** › función `limpiarTemporales` › *Según tiempo* › *Diario*.
- **Bitácora:** la hoja de datos tiene la pestaña `Bitacora` con quién creó, editó, subió o borró cada cosa.
- Los documentos eliminados quedan **30 días en la papelera de Drive**.

## Qué guarda

- **Categorías:** Títulos y diplomas · Certificados y capacitaciones · Documentos de identidad · Nombramiento y contrato · Evaluación del desempeño · Constancias y permisos · Otros (se cambian en `CATEGORIAS`, al inicio de `Code.gs`).
- **Por documento:** título, fecha, vencimiento (opcional, para avisar de constancias o licencias por vencer), notas y el archivo (PDF, imagen o Word, máximo 15 MB).
- **En Drive:** `Personal / <Nombre · DUI> / <Categoría> / archivo`. Los archivos NO se comparten con nadie: solo el dueño de la cuenta los ve en Drive.

## Seguridad

- El token de API vive solo en Apps Script (Propiedades del script) y en Vercel. Nunca en el repositorio ni en el navegador.
- PULSO verifica en el servidor que quien llama sea **administrador** antes de reenviar cualquier pedido.
- La pantalla propia bloquea 15 minutos tras 5 claves incorrectas; la sesión dura 6 horas.
- Son datos personales: no comparta la URL junto con la clave de acceso.
