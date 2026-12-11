/**
 * Iconos y colores del desplegable «Services» del menú de PULSO (pedido del
 * usuario, 2026-12-11): cada opción lleva un dibujo acorde a lo que dice y cada
 * sección su propio color, legible en modo claro y oscuro. SVG a mano, trazo
 * currentColor, como el resto de iconos de PULSO.
 */
import type { ReactNode } from "react";

const P: Record<string, ReactNode> = {
  inicio: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9" /><path d="M10 20v-6h4v6" /></>,
  buscar: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  ingresos: <><rect x="6" y="4" width="12" height="17" rx="2" /><path d="M9 4V3h6v1" /><path d="M9 10h6M9 14h6M9 18h3" /></>,
  cama: <><path d="M3 7v12M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6" /><circle cx="7" cy="11" r="2" /></>,
  estetoscopio: <><path d="M6 3v6a4 4 0 0 0 8 0V3" /><path d="M10 13v2a5 5 0 0 0 10 0v-1" /><circle cx="20" cy="12" r="2" /></>,
  telefono: <><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></>,
  traslado: <><path d="M7 4 3 8l4 4" /><path d="M3 8h14" /><path d="m17 20 4-4-4-4" /><path d="M21 16H7" /></>,
  ambulancia: <><path d="M3 17V7h11v10M14 10h4l3 4v3h-7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /><path d="M8.5 9.5v4M6.5 11.5h4" /></>,
  cruz: <><path d="M12 3v18M7 8h10" /></>,
  altas: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
  escudo: <><path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z" /><path d="M12 8v5M12 16h.01" /></>,
  impresora: <><path d="M7 9V3h10v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><path d="M7 14h10v7H7z" /></>,
  constancia: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /><path d="M12 12v6M9 15h6" /></>,
  capas: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></>,
  reponer: <><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 5v6h-6" /></>,
  documento: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h5" /></>,
  base: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  sirena: <><path d="M7 18v-6a5 5 0 0 1 10 0v6" /><path d="M5 21h14v-3H5zM12 2v2M4.2 6.2l1.4 1.4M19.8 6.2l-1.4 1.4" /></>,
  salida: <><path d="M10 4H5v16h5" /><path d="M14 8l4 4-4 4M18 12H9" /></>,
  pulso: <><path d="M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.4 8.8 11.4 8.8 11.4s8.8-6 8.8-11.4" /><path d="M3.5 12h4l2-3 3 6 2-3h6" /></>,
  tabla: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 4v16" /></>,
  grafica: <><path d="M3 3v18h18" /><path d="M8 17v-5M13 17V8M18 17v-9" /></>,
  personas: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></>,
  rastreo: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21" /><circle cx="12" cy="9.5" r="2.5" /></>,
  bitacora: <><path d="M4 4h11a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3z" /><path d="M4 18a3 3 0 0 1 3-3h11M8 8h6" /></>,
  calendario: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  reloj: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  avion: <><path d="M10 14 3 11l1.5-1.5 6.5 1 4-4.5c1-1 2.6-1.4 3.5-.5s.5 2.5-.5 3.5l-4.5 4 1 6.5L13.5 21z" /></>,
  agenda: <><path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6z" /><path d="M6 3v18M3 7h3M3 12h3M3 17h3" /><path d="M10 9h6M10 13h6" /></>,
  examen: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="m8.5 9 1.5 1.5L13 7.5M8.5 15l1.5 1.5 3-3" /></>,
  llave: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l3 3M15 8l2 2" /></>,
  usuarioX: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="m17 8 4 4M21 8l-4 4" /></>,
  usuarioMas: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M19 7v6M16 10h6" /></>,
  aprobar: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="m8 12 3 3 5-6" /></>,
  alerta: <><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17h.01" /></>,
  engranaje: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" /></>,
  historial: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
  pantalla: <><rect x="2" y="4" width="20" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></>,
  mensaje: <><path d="M4 4h16v12H8l-4 4z" /><path d="M8 9h8M8 12h5" /></>,
  tarjeta: <><rect x="2" y="5" width="20" height="14" rx="2" /><circle cx="8" cy="12" r="2.5" /><path d="M13 10h5M13 14h4" /></>,
  candado: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
};

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Primer acierto gana: lo más específico va arriba.
const REGLAS: [RegExp, string][] = [
  [/acceso por usuario/, "candado"],
  [/^inicio/, "inicio"],
  [/buscar|busqueda de paciente/, "buscar"],
  [/telefono/, "telefono"],
  [/control de ingresos|cola|expedientes creados|ingresos por/, "ingresos"],
  [/consulta externa/, "estetoscopio"],
  [/otro hospital|externo/, "ambulancia"],
  [/traslado/, "traslado"],
  [/fallecid|defuncion/, "cruz"],
  [/alta/, "altas"],
  [/conapina|fgr|lesion/, "escudo"],
  [/impresion/, "impresora"],
  [/reposicion/, "reponer"],
  [/incapacidades por area/, "capas"],
  [/incapacidad/, "constancia"],
  [/simmow/, "base"],
  [/anexo|documento/, "documento"],
  [/egreso/, "salida"],
  [/emergencia|censo/, "sirena"],
  [/matriz|tabla/, "tabla"],
  [/indicador|productividad|tabulador|tendencia|resumen/, "grafica"],
  [/uci|ucin|cuidados/, "pulso"],
  [/ocupacion|cama|hospital dia|pacientes/, "cama"],
  [/rastreo/, "rastreo"],
  [/bitacora/, "bitacora"],
  [/vacacion/, "avion"],
  [/inconsistencia/, "alerta"],
  [/marcacion|personal por dia/, "reloj"],
  [/plan|horario|citas|turno/, "calendario"],
  [/directorio|agenda/, "agenda"],
  [/evaluacion/, "examen"],
  [/deshabilitad|baja/, "usuarioX"],
  [/registros de medicos|registro de medico/, "usuarioMas"],
  [/solicitudes sis|sis/, "llave"],
  [/tramite|aprobacion/, "aprobar"],
  [/inconsistencia/, "alerta"],
  [/configuracion/, "engranaje"],
  [/historial/, "historial"],
  [/pantalla|llamado/, "pantalla"],
  [/mensaje|aviso/, "mensaje"],
  [/tarjeta|fecha generica/, "tarjeta"],
  [/usuario|personal|grupo|trabajo social|asignacion|gestion|seguimiento/, "personas"],
];

/** Clave del dibujo que va con una opción del menú de services. */
export function iconoServices(label: string): string {
  const t = sinTildes(label);
  for (const [re, k] of REGLAS) if (re.test(t)) return k;
  return "documento";
}

export function dibujoServices(clave: string): ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      width={14}
      height={14}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {P[clave] ?? P.documento}
    </svg>
  );
}

// Color por sección: el recuadro del ícono. Claro: fondo suave y trazo oscuro;
// oscuro: fondo translúcido y trazo claro.
const TONOS: Record<string, [string, string]> = {
  sky: ["bg-sky-100 text-sky-700", "bg-sky-400/15 text-sky-300"],
  indigo: ["bg-indigo-100 text-indigo-700", "bg-indigo-400/15 text-indigo-300"],
  amber: ["bg-amber-100 text-amber-700", "bg-amber-400/15 text-amber-300"],
  violet: ["bg-violet-100 text-violet-700", "bg-violet-400/15 text-violet-300"],
  rose: ["bg-rose-100 text-rose-700", "bg-rose-400/15 text-rose-300"],
  red: ["bg-red-100 text-red-700", "bg-red-400/15 text-red-300"],
  emerald: ["bg-emerald-100 text-emerald-700", "bg-emerald-400/15 text-emerald-300"],
  orange: ["bg-orange-100 text-orange-700", "bg-orange-400/15 text-orange-300"],
  teal: ["bg-teal-100 text-teal-700", "bg-teal-400/15 text-teal-300"],
  cyan: ["bg-cyan-100 text-cyan-700", "bg-cyan-400/15 text-cyan-300"],
  blue: ["bg-blue-100 text-blue-700", "bg-blue-400/15 text-blue-300"],
  slate: ["bg-slate-200 text-slate-700", "bg-slate-400/15 text-slate-300"],
};

const TONO_SECCION: [RegExp, string][] = [
  [/pacientes/, "sky"],
  [/solicitudes|avisos/, "indigo"],
  [/documentos/, "amber"],
  [/emergencia/, "red"],
  [/cuidados/, "rose"],
  [/trabajo social/, "violet"],
  [/reportes/, "emerald"],
  [/mi area|mi horario/, "teal"],
  [/sis/, "orange"],
  [/consulta externa/, "cyan"],
  [/administracion|auditoria|accesos/, "slate"],
];

export function tonoServices(seccion: string | undefined, label: string, claro: boolean): string {
  const s = sinTildes(seccion || "");
  let tono = "blue";
  if (/fallecid|defuncion/.test(sinTildes(label))) tono = "rose";
  else for (const [re, t] of TONO_SECCION) if (re.test(s)) { tono = t; break; }
  return TONOS[tono][claro ? 0 : 1];
}
