"use client";

/**
 * ESDOMED SERVICES dentro de PULSO (menú «ESDOMED Services», solo admins).
 *
 * Las pantallas de Administración y Mi área de ESDOMED services se muestran tal
 * cual, editables, dentro de un iframe. Services detecta que está embebido y
 * oculta su propio menú lateral (Sidebar), y solo permite ser embebido por
 * PULSO (CSP frame-ancestors en su next.config.ts). La sesión es la de
 * ESDOMED services: la primera vez se inicia sesión ahí dentro.
 */

import { useEffect, useRef, useState } from "react";

export const SERVICES_URL = "https://esdomed-services.vercel.app";

export type PantallaServices = { id: string; label: string; detail: string; ruta: string; seccion: "Administración" | "Mi área" };

export const PANTALLAS_SERVICES: PantallaServices[] = [
  { id: "panel-svc-usuarios", label: "Usuarios", detail: "Cuentas de ESDOMED services", ruta: "/dashboard/usuarios", seccion: "Administración" },
  { id: "panel-svc-registros-medicos", label: "Registros de médicos", detail: "Solicitudes de registro de médicos", ruta: "/dashboard/registros-medicos", seccion: "Administración" },
  { id: "panel-svc-aprobacion-tramites", label: "Gestión de Trámites", detail: "Aprobar, rechazar y anular trámites", ruta: "/dashboard/aprobacion-tramites", seccion: "Administración" },
  { id: "panel-svc-inconsistencias", label: "Inconsistencias de marcación", detail: "Reporte mensual de descuentos", ruta: "/dashboard/inconsistencias-marcacion", seccion: "Administración" },
  { id: "panel-svc-evaluacion", label: "Evaluación de personal", detail: "Evaluación del desempeño", ruta: "/dashboard/evaluacion-desempeno", seccion: "Administración" },
  { id: "panel-svc-configuracion", label: "Configuración", detail: "Servicios y camas", ruta: "/dashboard/configuracion/servicios", seccion: "Administración" },
  { id: "panel-svc-planes", label: "Planes de trabajo (editor completo)", detail: "Crear meses, grupos, metas y vacaciones", ruta: "/esdomed-horarios/planes", seccion: "Mi área" },
  { id: "panel-svc-mi-horario", label: "Mi horario", detail: "Horario personal", ruta: "/esdomed-horarios/mi-horario", seccion: "Mi área" },
  { id: "panel-svc-personal", label: "Personal de trabajo", detail: "Equipo ESDOMED por grupo", ruta: "/dashboard/personal", seccion: "Mi área" },
  { id: "panel-svc-evaluacion-linea", label: "Evaluación en línea", detail: "Prueba en línea del personal operativo", ruta: "/dashboard/personal/evaluacion", seccion: "Mi área" },
  { id: "panel-svc-horarios-area", label: "Horarios por área", detail: "Planes de otras áreas del hospital", ruta: "/horarios", seccion: "Mi área" },
  { id: "panel-svc-mis-tramites", label: "Trámites de Personal", detail: "Presentar y ver trámites", ruta: "/dashboard/mis-tramites", seccion: "Mi área" },
  { id: "panel-svc-mis-marcaciones", label: "Mis marcaciones", detail: "Marcaciones e inconsistencias propias", ruta: "/dashboard/mis-marcaciones", seccion: "Mi área" },
  { id: "panel-svc-directorio", label: "Directorio de extensiones", detail: "Extensiones del hospital", ruta: "/dashboard/directorio-extensiones", seccion: "Mi área" },
];

export const PANTALLA_SERVICES_POR_ID = new Map(PANTALLAS_SERVICES.map((p) => [p.id, p]));

export function ServicesEmbebido({ pantalla, isLight }: { pantalla: PantallaServices; isLight: boolean }) {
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
  const url = `${SERVICES_URL}${pantalla.ruta}`;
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
