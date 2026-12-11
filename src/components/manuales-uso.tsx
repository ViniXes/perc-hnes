"use client";

/**
 * MANUALES DE USO (menú lateral, grupo Gestión).
 *
 * Los manuales son archivos estáticos en /public/manuales (PDF y un video MP4):
 * NO van dentro del bundle. Este componente se carga con next/dynamic solo
 * cuando se abre la ventana, y el video usa preload="none" (no baja nada hasta
 * que se toca «Ver video»). Cada cuenta ve SOLO los manuales
 * de lo que tiene en su menú (mismos permisos del menú lateral): quien no tiene
 * memos no ve manuales de memos ni de Consulta Externa. En modo verificación se
 * filtra con el perfil de la cuenta que se está viendo.
 *
 * Para agregar un manual: copiar el archivo a public/manuales/ y sumar una
 * entrada en MANUALES con su `para`.
 */

import { useEffect, useState } from "react";

export type PerfilManuales = {
  /** Administradores de PULSO (tienen el menú Memorándums). */
  esAdmin: boolean;
  /** Administradores de ESDOMED (bandeja y relación con los hospitales de la red). */
  esAdminEsdomed: boolean;
  /** Jefatura / asistente de Consulta Externa o acceso panel-memos-consulta-externa. */
  memosConsultaExterna: boolean;
  /** Cuenta con Bandeja de memos (ESDOMED, Consulta Externa o SIS). */
  bandejaMemos: boolean;
  /** Administradores y gestores del Comité de Expediente Clínico (cecGestor). */
  gestorComite: boolean;
  /** Ve el menú «Agenda. C. Externa» (admins, Jefatura C.E., Dr. Cartagena, Dra. Gil). */
  agendaCE?: boolean;
};

type Manual = {
  id: string;
  titulo: string;
  detalle: string;
  pdf?: string;
  video?: string;
  paginas?: string;
  para: (p: PerfilManuales) => boolean;
};

const TODOS = () => true;

const MANUALES: Manual[] = [
  {
    id: "dos-pasos",
    titulo: "Verificación en dos pasos",
    detalle: "Cómo activarla con Google Authenticator o Microsoft Authenticator, entrar con el código y cambiar de celular.",
    pdf: "/manuales/verificacion-en-dos-pasos.pdf",
    video: "/manuales/verificacion-en-dos-pasos.mp4",
    para: TODOS,
  },
  {
    id: "general",
    titulo: "Manual general de PULSO",
    detalle: "Perfiles de usuario, tabuladores, ventanas de captura mensual, soporte técnico e instalación en el celular.",
    pdf: "/manuales/manual-general-pulso.pdf",
    para: TODOS,
  },
  {
    id: "memos-ce",
    titulo: "Memorándums de Consulta Externa",
    detalle: "Redactar, firmar, sellar y enviar memorándums de la Jefatura de Consulta Externa.",
    pdf: "/manuales/memorandums-consulta-externa.pdf",
    para: (p) => p.esAdmin || p.memosConsultaExterna,
  },
  {
    id: "bandeja",
    titulo: "Bandeja de memos",
    detalle: "Ver los memos recibidos, confirmar de recibido y revisar los enviados.",
    pdf: "/manuales/bandeja-de-memos.pdf",
    para: (p) => p.bandejaMemos,
  },
  {
    id: "comite-control-captura",
    titulo: "Comité de Expediente Clínico: bloquear, desbloquear y cierre",
    detalle: "Cómo abrir y volver a bloquear las listas del comité en «Control de captura» y cómo funciona el cierre del 5to día hábil a las 11:59 p. m.",
    pdf: "/manuales/comite-control-captura.pdf",
    para: (p) => p.gestorComite,
  },
  {
    id: "agenda-ce",
    titulo: "Agenda de Consulta Externa",
    detalle: "Bloquear y abrir la agenda de los médicos especialistas: días completos, horas, rangos de fechas y mes abierto.",
    pdf: "/manuales/agenda-consulta-externa.pdf",
    para: (p) => !!p.agendaCE,
  },
  {
    id: "hospitales-monitoreo",
    titulo: "Hospitales: conectar el monitoreo a PULSO",
    detalle: "Guía para que cada hospital de la red publique su avance mensual desde Google Sheets (para compartir con los hospitales).",
    pdf: "/manuales/conectar-monitoreo-hospitales.pdf",
    para: (p) => p.esAdminEsdomed,
  },
  {
    id: "hospitales-matriz",
    titulo: "Hospitales: avance mensual de la matriz",
    detalle: "Instructivo para publicar el estado de entrega de la matriz de producción distribuida (para compartir con los hospitales).",
    pdf: "/manuales/avance-mensual-matriz.pdf",
    para: (p) => p.esAdminEsdomed,
  },
];

export default function ManualesUso({
  perfil,
  onClose,
}: {
  perfil: PerfilManuales;
  onClose: () => void;
}) {
  const [video, setVideo] = useState<string | null>(null);
  const lista = MANUALES.filter((m) => m.para(perfil));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manuales de uso"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4"
      onClick={onClose}
    >
      <div className="modal-fade-in fixed inset-0 bg-slate-950/70 backdrop-blur-sm" />
      <div
        onClick={(event) => event.stopPropagation()}
        style={{ backgroundColor: "var(--surface, #181a1f)", borderColor: "var(--border, rgba(255,255,255,0.08))" }}
        className="modal-pop-in relative my-8 w-full max-w-2xl overflow-hidden rounded-3xl border shadow-2xl shadow-black/50"
      >
        <div className="h-1 w-full" style={{ background: "linear-gradient(90deg, #0ea5e9, #1d4ed8)" }} />
        <div className="max-h-[86vh] overflow-y-auto px-5 pb-6 pt-5 sm:px-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-lg"
                style={{ background: "linear-gradient(135deg, #0ea5e9, #1d4ed8)" }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                  <path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Zm0 0A2 2 0 0 0 6 21.5h13" />
                  <path d="M9 7.5h6M9 11h4" />
                </svg>
              </span>
              <div>
                <h3 className="text-lg font-bold" style={{ color: "var(--text)" }}>Manuales de uso</h3>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Guías paso a paso de PULSO. Se abren en una pestaña nueva.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="rounded-full p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <ul className="space-y-3">
            {lista.map((m) => (
              <li
                key={m.id}
                className="rounded-2xl border p-4"
                style={{ borderColor: "var(--border, rgba(255,255,255,0.08))" }}
              >
                <p className="text-[15px] font-semibold" style={{ color: "var(--text)" }}>{m.titulo}</p>
                <p className="mt-1 text-[13px] leading-snug" style={{ color: "var(--text-muted)" }}>{m.detalle}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {m.pdf ? (
                    <a
                      href={m.pdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-sky-500"
                    >
                      Abrir manual (PDF)
                    </a>
                  ) : null}
                  {m.video ? (
                    <button
                      type="button"
                      onClick={() => setVideo((v) => (v === m.id ? null : m.id))}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/50 px-3.5 py-2 text-sm font-semibold text-sky-400 transition hover:bg-sky-500/10"
                    >
                      {video === m.id ? "Ocultar video" : "Ver video"}
                    </button>
                  ) : null}
                </div>
                {m.video && video === m.id ? (
                  <video
                    className="mt-3 w-full rounded-xl bg-black"
                    src={m.video}
                    controls
                    autoPlay
                    playsInline
                    preload="none"
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
