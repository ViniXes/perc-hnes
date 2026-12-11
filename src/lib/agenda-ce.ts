// =============================================================================
// AGENDA DE CONSULTA EXTERNA (menú «Agenda. C. Externa», 11/12/2026)
//
// Fuente: memo N.º 2026-HNES-CEX-11 (Dra. Brenda Abigail Benítez Benítez, 8/12/2026)
// "Notificación de horarios de médicos especialistas asignados a Consulta Externa
// HNES para apertura de agenda 2027", y la programación de horas 2027 de RRHH
// (asuetos y vacaciones institucionales).
//
// Cada médico tiene sus días fijos de atención (horario del memo). En el calendario
// se bloquean días (vacaciones, incapacidad, congreso...) o se abre un día extra; y
// cada mes se marca si la agenda ya se abrió en el sistema.
// No se trabaja sábado, domingo ni asueto/vacación institucional.
// =============================================================================

import { getDateKey, getFeriadosNacionales } from "@/lib/periodos";

export const COLECCION_AGENDA_CE = "agendaConsultaExterna";
/** Acceso otorgable desde Usuarios (p. ej. Dr. César Cartagena). */
export const GRANT_AGENDA_CE = "panel-agenda-ce";

export type EspecialidadCE = {
  id: string;
  nombre: string;
};

export const ESPECIALIDADES_CE: EspecialidadCE[] = [
  { id: "cardiologia", nombre: "Cardiología" },
  { id: "cirugia-cardiovascular", nombre: "Cirugía Cardiovascular" },
  { id: "cirugia-toracica", nombre: "Cirugía Torácica" },
  { id: "infectologia", nombre: "Infectología" },
  { id: "oncologia", nombre: "Oncología" },
  { id: "hematologia", nombre: "Hematología" },
];

/** Un bloque del horario: días de la semana (1 = lunes ... 5 = viernes). */
export type BloqueHorario = { dias: number[]; hora: string; actividad: string };

export type MedicoCE = {
  id: string;
  nombre: string;
  especialidad: string;
  horario: BloqueHorario[];
  /** Agregado desde PULSO (no viene del memo). */
  agregado?: boolean;
};

const LV = [1, 2, 3, 4, 5];
const CE = "Consulta externa";

export const MEDICOS_CE_BASE: MedicoCE[] = [
  // CARDIOLOGÍA
  {
    id: "cabrera-candray",
    nombre: "Dr. Marcial F. Cabrera Candray",
    especialidad: "cardiologia",
    horario: [
      { dias: [1, 4], hora: "8:00 – 12:00 p. m.", actividad: "Clínica de anticoagulantes" },
      { dias: [2, 3, 5], hora: "8:00 – 12:00 p. m.", actividad: CE },
    ],
  },
  // CIRUGÍA TORÁCICA
  {
    id: "argueta-cruz",
    nombre: "Dr. Ricardo José Argueta Cruz",
    especialidad: "cirugia-toracica",
    horario: [{ dias: [2], hora: "1:30 – 3:30 p. m.", actividad: CE }],
  },
  // INFECTOLOGÍA
  {
    id: "molina-guzman",
    nombre: "Dr. Gustavo Molina Guzmán",
    especialidad: "infectologia",
    horario: [{ dias: LV, hora: "7:00 – 11:00 a. m.", actividad: CE }],
  },
  {
    id: "sandoval-vilchez",
    nombre: "Dr. Alvaro Enrique Sandoval Vilchez",
    especialidad: "infectologia",
    horario: [{ dias: LV, hora: "7:00 – 11:00 a. m.", actividad: CE }],
  },
  // ONCOLOGÍA
  {
    id: "palacios-martinez",
    nombre: "Dr. Álvaro Ernesto Palacios Martínez Quezada",
    especialidad: "oncologia",
    horario: [{ dias: LV, hora: "7:00 – 9:00 a. m.", actividad: CE }],
  },
  {
    id: "chicas-garcia",
    nombre: "Dr. Luis Fernando Chicas García",
    especialidad: "oncologia",
    horario: [{ dias: LV, hora: "7:00 – 9:00 a. m.", actividad: CE }],
  },
  {
    id: "rodriguez-marinero",
    nombre: "Dr. Leandro Jeovany Rodríguez Marinero",
    especialidad: "oncologia",
    horario: [{ dias: [1, 3, 5], hora: "1:00 – 3:00 p. m.", actividad: CE }],
  },
  {
    id: "orellana-rubio",
    nombre: "Dr. Efraín de Jesús Orellana Rubio",
    especialidad: "oncologia",
    horario: [{ dias: LV, hora: "9:00 – 11:00 a. m.", actividad: CE }],
  },
  // HEMATOLOGÍA
  {
    id: "lima-valencia",
    nombre: "Dra. Marta Griselda Lima Valencia",
    especialidad: "hematologia",
    horario: [
      { dias: [1, 2, 3, 4], hora: "7:00 – 9:00 a. m.", actividad: CE },
      { dias: [5], hora: "7:00 – 9:00 a. m.", actividad: "Lectura de médula ósea" },
    ],
  },
  {
    id: "martinez-miranda",
    nombre: "Dra. Maritza Martínez Miranda",
    especialidad: "hematologia",
    horario: [{ dias: LV, hora: "6:30 – 8:30 a. m.", actividad: CE }],
  },
  {
    id: "alfaro-lopez",
    nombre: "Dra. Sonia Elizabeth Alfaro López",
    especialidad: "hematologia",
    horario: [
      { dias: LV, hora: "7:00 – 9:00 a. m.", actividad: "Procedimientos de Hematología" },
      { dias: LV, hora: "9:00 a. m. – 1:00 p. m.", actividad: CE },
    ],
  },
  {
    id: "franco-castillo",
    nombre: "Dr. Ricardo Ernesto Franco Castillo",
    especialidad: "hematologia",
    horario: [{ dias: LV, hora: "7:30 – 11:30 a. m.", actividad: CE }],
  },
  {
    id: "valencia-morales",
    nombre: "Dr. José Héctor Valencia Morales",
    especialidad: "hematologia",
    horario: [{ dias: LV, hora: "7:00 a. m. – 3:00 p. m.", actividad: CE }],
  },
];

/** Conferencias semanales: no agendar pacientes en ese horario (memo CEX-11). */
export const CONFERENCIAS_CE: { especialidad: string; dia: number; hora: string }[] = [
  { especialidad: "oncologia", dia: 2, hora: "9:00 – 10:00 a. m." },
  { especialidad: "hematologia", dia: 2, hora: "7:30 – 9:00 a. m." },
  { especialidad: "cardiologia", dia: 1, hora: "7:30 – 8:40 a. m." },
];

/** Motivos de bloqueo (lista corta; "Otro" pide detalle). */
export const MOTIVOS_BLOQUEO = [
  "Vacaciones",
  "Incapacidad",
  "Licencia / permiso",
  "Capacitación o congreso",
  "Misión oficial",
  "Turno / cirugía programada",
  "Reunión o comité",
  "Otro",
];

// Asuetos y vacaciones institucionales 2027 (programación de horas de RRHH).
const NO_LABORABLES_2027: [string, string][] = [
  ["2027-01-01", "Año Nuevo"],
  ["2027-03-22", "Vacación de Semana Santa"],
  ["2027-03-23", "Vacación de Semana Santa"],
  ["2027-03-24", "Vacación de Semana Santa"],
  ["2027-03-25", "Vacación de Semana Santa"],
  ["2027-03-26", "Vacación de Semana Santa"],
  ["2027-03-29", "Vacación de Semana Santa"],
  ["2027-05-10", "Día de la Madre"],
  ["2027-06-17", "Día del Padre"],
  ["2027-08-02", "Vacación Salvador del Mundo"],
  ["2027-08-03", "Vacación Salvador del Mundo"],
  ["2027-08-04", "Vacación Salvador del Mundo"],
  ["2027-08-05", "Vacación Salvador del Mundo"],
  ["2027-08-06", "Vacación Salvador del Mundo"],
  ["2027-09-15", "Día de la Independencia"],
  ["2027-11-02", "Día de los Difuntos"],
  ["2027-12-24", "Vacación de Navidad"],
  ["2027-12-27", "Vacación de Navidad"],
  ["2027-12-28", "Vacación de Navidad"],
  ["2027-12-29", "Vacación de Navidad"],
  ["2027-12-30", "Vacación de Navidad"],
  ["2027-12-31", "Vacación de Navidad"],
];

/**
 * Días no laborables del año (fecha -> nombre): asuetos nacionales, vacaciones
 * institucionales del año (2027) y días bloqueados en «Días hábiles» de PULSO.
 */
export function noLaborablesDelAnio(anio: number, extra: string[] = []): Map<string, string> {
  const mapa = new Map<string, string>(getFeriadosNacionales(anio));
  if (anio === 2027) for (const [f, n] of NO_LABORABLES_2027) mapa.set(f, n);
  for (const f of extra) if (f.startsWith(`${anio}-`) && !mapa.has(f)) mapa.set(f, "Día no hábil (calendario PULSO)");
  return mapa;
}

/** Día de la semana 1..7 (lunes = 1) de "YYYY-MM-DD" sin líos de zona horaria. */
export function diaSemana(fecha: string): number {
  const [y, m, d] = fecha.split("-").map(Number);
  const js = new Date(y, m - 1, d).getDay();
  return js === 0 ? 7 : js;
}

/** Bloques del horario del médico que tocan ese día de la semana. */
export function horarioDelDia(medico: MedicoCE, dia: number): BloqueHorario[] {
  return medico.horario.filter((b) => b.dias.includes(dia));
}

/** Fechas lunes a viernes de un mes ("YYYY-MM-DD"). */
export function diasHabilesDelMes(anio: number, mes0: number): string[] {
  const out: string[] = [];
  const d = new Date(anio, mes0, 1);
  while (d.getMonth() === mes0) {
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) out.push(getDateKey(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

/** Fechas entre dos días (incluidos). */
export function fechasEntre(desde: string, hasta: string): string[] {
  if (!desde || !hasta) return [];
  const [a, b] = desde <= hasta ? [desde, hasta] : [hasta, desde];
  const [y, m, d] = a.split("-").map(Number);
  const cur = new Date(y, m - 1, d);
  const out: string[] = [];
  for (let i = 0; i < 400; i++) {
    const k = getDateKey(cur);
    if (k > b) break;
    out.push(k);
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

export const NOMBRES_MES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
export const NOMBRES_DIA = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export function nombreEspecialidad(id: string): string {
  return ESPECIALIDADES_CE.find((e) => e.id === id)?.nombre ?? id;
}

/** Texto corto del horario: "Lun–Vie 7:00 – 11:00 a. m." */
export function resumenHorario(medico: MedicoCE): string {
  const corto = ["", "Lun", "Mar", "Mié", "Jue", "Vie"];
  return medico.horario
    .map((b) => {
      const dias =
        b.dias.join(",") === "1,2,3,4,5"
          ? "Lun–Vie"
          : b.dias.join(",") === "1,2,3,4"
            ? "Lun–Jue"
            : b.dias.map((x) => corto[x]).join(", ");
      return `${dias} ${b.hora}${b.actividad !== CE ? ` (${b.actividad})` : ""}`;
    })
    .join(" · ");
}
