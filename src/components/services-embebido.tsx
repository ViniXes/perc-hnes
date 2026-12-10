"use client";

/**
 * ESDOMED SERVICES dentro de PULSO (menú «ESDOMED Services», solo admins).
 *
 * Todas las pantallas del menú de ESDOMED services se muestran tal
 * cual, editables, dentro de un iframe. Services detecta que está embebido y
 * oculta su propio menú lateral (Sidebar), y solo permite ser embebido por
 * PULSO (CSP frame-ancestors en su next.config.ts). La sesión es la de
 * ESDOMED services: la primera vez se inicia sesión ahí dentro.
 */

import { useEffect, useRef, useState } from "react";

export const SERVICES_URL = "https://esdomed-services.vercel.app";

export type PantallaServices = { id: string; label: string; detail: string; ruta: string; seccion: string };

// Mismo orden y secciones que el menú de ESDOMED services (src/lib/navEsdomed.ts de
// ese repo). Si Services agrega una pantalla, se agrega aquí.
export const SECCIONES_SERVICES: string[] = ["Inicio", "Pacientes", "Solicitudes y avisos", "Documentos", "Emergencia", "Cuidados críticos", "Trabajo Social", "Reportes", "Mi área", "SIS", "Administración", "Auditoría"];

export const PANTALLAS_SERVICES: PantallaServices[] = [
  { id: "panel-svc-inicio", label: "Inicio de Services", detail: "Panel de inicio de ESDOMED services", ruta: "/dashboard", seccion: "Inicio" },
  { id: "panel-svc-buscar-paciente", label: "Buscar paciente", detail: "Búsqueda de pacientes", ruta: "/dashboard/buscar-paciente", seccion: "Pacientes" },
  { id: "panel-svc-control-ingresos", label: "Control de ingresos", detail: "Cola de expedientes e ingresos", ruta: "/dashboard/control-ingresos", seccion: "Pacientes" },
  { id: "panel-svc-pacientes", label: "Pacientes", detail: "Pacientes hospitalizados", ruta: "/dashboard/pacientes", seccion: "Pacientes" },
  { id: "panel-svc-hospital-dia", label: "Hospital Día", detail: "Pacientes de Hospital Día", ruta: "/dashboard/hospital-dia", seccion: "Pacientes" },
  { id: "panel-svc-consulta-externa", label: "Consulta Externa", detail: "Subsistema de Consulta Externa", ruta: "/consulta-externa", seccion: "Pacientes" },
  { id: "panel-svc-busqueda-telefono", label: "Búsqueda de teléfono", detail: "Buscar pacientes por teléfono", ruta: "/dashboard/busqueda-telefono", seccion: "Pacientes" },
  { id: "panel-svc-traslados", label: "Traslados", detail: "Solicitudes de traslado", ruta: "/dashboard/traslados", seccion: "Solicitudes y avisos" },
  { id: "panel-svc-traslados-externos", label: "Traslado a otro hospital", detail: "Traslados externos", ruta: "/dashboard/traslados-externos", seccion: "Solicitudes y avisos" },
  { id: "panel-svc-fallecidos", label: "Fallecidos", detail: "Notificaciones de fallecidos", ruta: "/dashboard/fallecidos", seccion: "Solicitudes y avisos" },
  { id: "panel-svc-altas-vivos", label: "Verificación de Altas", detail: "Altas por verificar", ruta: "/dashboard/altas-vivos", seccion: "Solicitudes y avisos" },
  { id: "panel-svc-conapina-fgr", label: "Avisos CONAPINA / FGR", detail: "Avisos a CONAPINA y FGR", ruta: "/dashboard/conapina-fgr", seccion: "Solicitudes y avisos" },
  { id: "panel-svc-impresiones", label: "Impresiones", detail: "Solicitudes de impresión", ruta: "/dashboard/impresiones", seccion: "Documentos" },
  { id: "panel-svc-incapacidades", label: "Incapacidades", detail: "Constancias de incapacidad", ruta: "/dashboard/incapacidades", seccion: "Documentos" },
  { id: "panel-svc-incapacidades-area", label: "Incapacidades por área", detail: "Incapacidades por área", ruta: "/dashboard/incapacidades/por-area", seccion: "Documentos" },
  { id: "panel-svc-incapacidades-reposicion", label: "Reposición de incapacidad", detail: "Reponer incapacidades anteriores", ruta: "/dashboard/incapacidades/reposicion", seccion: "Documentos" },
  { id: "panel-svc-anexo5", label: "Anexo 5", detail: "Anexo 5", ruta: "/dashboard/anexo5", seccion: "Documentos" },
  { id: "panel-svc-simmow", label: "SIMMOW", detail: "Reportes SIMMOW", ruta: "/dashboard/simmow", seccion: "Documentos" },
  { id: "panel-svc-emergencia", label: "Atendidos en emergencia", detail: "Atenciones de emergencia", ruta: "/dashboard/emergencia", seccion: "Emergencia" },
  { id: "panel-svc-emergencia-egresos", label: "Egresos de emergencia", detail: "Egresos de emergencia", ruta: "/dashboard/emergencia/egresos", seccion: "Emergencia" },
  { id: "panel-svc-cc-registro", label: "Registro UCI / UCIN", detail: "Fichas UCI / UCIN", ruta: "/dashboard/cuidados-criticos/registro", seccion: "Cuidados críticos" },
  { id: "panel-svc-cc-matriz", label: "Matriz UCI / UCIN", detail: "Matriz de fichas", ruta: "/dashboard/cuidados-criticos", seccion: "Cuidados críticos" },
  { id: "panel-svc-cc-indicadores", label: "Indicadores UCI / UCIN", detail: "Indicadores mensuales", ruta: "/dashboard/cuidados-criticos/indicadores", seccion: "Cuidados críticos" },
  { id: "panel-svc-ts-asignaciones", label: "Asignaciones", detail: "Asignaciones de TS", ruta: "/dashboard/gestiones/asignaciones", seccion: "Trabajo Social" },
  { id: "panel-svc-ts-rastreo", label: "Rastreo", detail: "Rastreo", ruta: "/dashboard/gestiones/rastreo", seccion: "Trabajo Social" },
  { id: "panel-svc-ts-seguimiento", label: "Seguimiento", detail: "Seguimiento de gestiones", ruta: "/dashboard/gestiones/seguimiento", seccion: "Trabajo Social" },
  { id: "panel-svc-ts-registro", label: "Registro de gestiones", detail: "Registro de gestiones", ruta: "/dashboard/gestiones", seccion: "Trabajo Social" },
  { id: "panel-svc-ts-productividad", label: "Productividad de TS", detail: "Productividad de Trabajo Social", ruta: "/dashboard/gestiones/productividad", seccion: "Trabajo Social" },
  { id: "panel-svc-ts-bitacora", label: "Bitácora del paciente", detail: "Bitácora del paciente", ruta: "/dashboard/gestiones/bitacora", seccion: "Trabajo Social" },
  { id: "panel-svc-rep-tabuladores", label: "Tabuladores", detail: "Tabuladores", ruta: "/dashboard/reportes/tabuladores", seccion: "Reportes" },
  { id: "panel-svc-rep-tablas-totales", label: "Tablas totales", detail: "Tablas totales", ruta: "/dashboard/reportes/tablas-totales", seccion: "Reportes" },
  { id: "panel-svc-rep-ocupacion", label: "Ocupación de camas", detail: "Ocupación de camas", ruta: "/dashboard/reportes/ocupacion-camas", seccion: "Reportes" },
  { id: "panel-svc-rep-traslados", label: "Traslados de cama", detail: "Traslados de cama", ruta: "/dashboard/reportes/traslados", seccion: "Reportes" },
  { id: "panel-svc-rep-matriz-uci", label: "Matriz UCI para Drive", detail: "Matriz UCI para Drive", ruta: "/dashboard/reportes/matriz-uci", seccion: "Reportes" },
  { id: "panel-svc-productividad", label: "Productividad", detail: "Productividad de ESDOMED", ruta: "/dashboard/productividad/esdomed", seccion: "Reportes" },
  { id: "panel-svc-planes", label: "Planes de trabajo (editor completo)", detail: "Crear meses, grupos, metas y vacaciones", ruta: "/esdomed-horarios/planes", seccion: "Mi área" },
  { id: "panel-svc-mi-horario", label: "Mi horario", detail: "Horario personal", ruta: "/esdomed-horarios/mi-horario", seccion: "Mi área" },
  { id: "panel-svc-personal", label: "Personal de trabajo", detail: "Equipo ESDOMED por grupo", ruta: "/dashboard/personal", seccion: "Mi área" },
  { id: "panel-svc-evaluacion-linea", label: "Evaluación en línea", detail: "Prueba en línea del personal operativo", ruta: "/dashboard/personal/evaluacion", seccion: "Mi área" },
  { id: "panel-svc-horarios-area", label: "Horarios por área", detail: "Planes de otras áreas del hospital", ruta: "/horarios", seccion: "Mi área" },
  { id: "panel-svc-mis-tramites", label: "Trámites de Personal", detail: "Presentar y ver trámites", ruta: "/dashboard/mis-tramites", seccion: "Mi área" },
  { id: "panel-svc-mis-marcaciones", label: "Mis marcaciones", detail: "Marcaciones e inconsistencias propias", ruta: "/dashboard/mis-marcaciones", seccion: "Mi área" },
  { id: "panel-svc-directorio", label: "Directorio de extensiones", detail: "Extensiones del hospital", ruta: "/dashboard/directorio-extensiones", seccion: "Mi área" },
  { id: "panel-svc-solicitudes-sis", label: "Solicitudes SIS", detail: "Solicitudes de usuario y firma SIS", ruta: "/dashboard/solicitudes-usuarios-sis", seccion: "SIS" },
  { id: "panel-svc-bajas-sis", label: "Usuarios SIS deshabilitados", detail: "Bajas de usuarios del SIS", ruta: "/dashboard/usuarios-sis-deshabilitados", seccion: "SIS" },
  { id: "panel-svc-usuarios", label: "Usuarios", detail: "Cuentas de ESDOMED services", ruta: "/dashboard/usuarios", seccion: "Administración" },
  { id: "panel-svc-registros-medicos", label: "Registros de médicos", detail: "Solicitudes de registro de médicos", ruta: "/dashboard/registros-medicos", seccion: "Administración" },
  { id: "panel-svc-aprobacion-tramites", label: "Gestión de Trámites", detail: "Aprobar, rechazar y anular trámites", ruta: "/dashboard/aprobacion-tramites", seccion: "Administración" },
  { id: "panel-svc-inconsistencias", label: "Inconsistencias de marcación", detail: "Reporte mensual de descuentos", ruta: "/dashboard/inconsistencias-marcacion", seccion: "Administración" },
  { id: "panel-svc-evaluacion", label: "Evaluación de personal", detail: "Evaluación del desempeño", ruta: "/dashboard/evaluacion-desempeno", seccion: "Administración" },
  { id: "panel-svc-configuracion", label: "Configuración", detail: "Servicios y camas", ruta: "/dashboard/configuracion/servicios", seccion: "Administración" },
  { id: "panel-svc-historial-busquedas", label: "Historial de búsquedas", detail: "Historial de búsquedas", ruta: "/dashboard/historial-busquedas", seccion: "Auditoría" },
  { id: "panel-svc-historial-consultas", label: "Historial de consultas", detail: "Historial de consultas", ruta: "/dashboard/historial-consultas", seccion: "Auditoría" },
];

// Para quien no es admin pero tiene cuenta en services (habilitado en «Acceso por
// usuario»): abre services en su inicio y services le muestra SU menú, con las
// restricciones de su rol (pedido del usuario, 2026-12-10).
export const PANTALLA_SERVICES_PROPIA: PantallaServices = {
  id: "panel-svc-propio",
  label: "Services",
  detail: "ESDOMED services con tu cuenta",
  ruta: "/",
  seccion: "Con tu usuario",
};

/** Menú de services de una persona (lo arma services según su rol) -> pantallas de PULSO. */
export type EntradaMenuServices = { href: string; label: string; seccion: string };
export function pantallasDesdeMenu(menu: EntradaMenuServices[]): PantallaServices[] {
  const vistos = new Set<string>();
  const out: PantallaServices[] = [];
  for (const e of menu) {
    const slug = e.href.replace(/^\/+/, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/-+$/, "") || "raiz";
    const id = `panel-svc-m-${slug}`;
    if (vistos.has(id)) continue;
    vistos.add(id);
    out.push({ id, label: e.label, detail: e.label, ruta: e.href, seccion: e.seccion || "Inicio" });
  }
  return out;
}

export const PANTALLA_SERVICES_POR_ID = new Map(
  [...PANTALLAS_SERVICES, PANTALLA_SERVICES_PROPIA].map((p) => [p.id, p]),
);

export function ServicesEmbebido({
  pantalla,
  isLight,
  onAccesos,
}: {
  pantalla: PantallaServices;
  isLight: boolean;
  /** Solo admins: abre «Acceso por usuario» (ya no está en el menú lateral). */
  onAccesos?: () => void;
}) {
  const [clave, setClave] = useState(0);
  const seccionRef = useRef<HTMLElement>(null);
  // Al elegir una entrada del menú, llevar la vista hasta la pantalla de
  // services (si no, queda arriba y confunde; pedido del usuario 2026-12-09).
  useEffect(() => {
    const t = window.setTimeout(() => {
      seccionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
    return () => window.clearTimeout(t);
  }, [pantalla.id]);
  // pulsoMenu=1: PULSO pone el menú y services oculta el suyo en /dashboard.
  // pulsoMenu=0: services muestra su propio menú (cuentas no admin).
  const url = `${SERVICES_URL}${pantalla.ruta}?pulsoMenu=${pantalla.id === PANTALLA_SERVICES_PROPIA.id ? 0 : 1}`;
  const btn = `rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
    isLight
      ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      : "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]"
  }`;
  return (
    <section ref={seccionRef} className="flex scroll-mt-2 flex-col gap-2">
      <div
        className={`flex flex-wrap items-center gap-2 rounded-2xl px-4 py-3 ${
          isLight ? "border border-slate-200 bg-white text-slate-900" : "border border-white/10 bg-[#202c41] text-slate-100"
        }`}
        title="Se usa la sesión de ESDOMED services: si pide iniciar sesión, entre con su usuario de services. Los cambios se guardan directo en ESDOMED services."
      >
        <div className="mr-auto">
          <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${isLight ? "text-slate-500" : "text-slate-400"}`}>
            ESDOMED Services · {pantalla.seccion}
          </p>
          <p className="font-semibold">{pantalla.label}</p>
        </div>
        {onAccesos ? (
          <button type="button" className={btn} onClick={onAccesos}>
            Acceso por usuario
          </button>
        ) : null}
        <button type="button" className={btn} onClick={() => setClave((k) => k + 1)}>
          Recargar
        </button>
        <a className={btn} href={url} target="_blank" rel="noopener noreferrer">
          Abrir en pestaña nueva
        </a>
      </div>
      {/* Casi toda la ventana: solo descuenta la barra de arriba (pedido del usuario, 2026-12-09). */}
      <iframe
        key={`${pantalla.id}-${clave}`}
        src={url}
        title={`ESDOMED Services · ${pantalla.label}`}
        className={`svc-iframe h-[calc(100dvh-5.5rem)] min-h-[560px] w-full rounded-xl border ${isLight ? "border-slate-200 bg-white" : "border-white/10 bg-[#0e1626]"}`}
        allow="clipboard-write"
      />
    </section>
  );
}
