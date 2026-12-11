"use client";

/**
 * AGENDA. C. EXTERNA (11/12/2026): control de apertura y bloqueo de la agenda de
 * los médicos especialistas de Consulta Externa (memo N.º 2026-HNES-CEX-11).
 *
 * - Cada médico atiende sus días fijos (horario del memo): esos días salen
 *   «Abierta». Sábado, domingo, asuetos y vacaciones institucionales no se
 *   trabajan (salen en gris y no se pueden tocar).
 * - Se tocan días (o se elige un rango) y se marcan «Bloquear» con su motivo, o
 *   «Abrir» (quita el bloqueo, o abre un día extra que el médico no atiende).
 * - Cada mes se marca «Agenda abierta» cuando ya se abrió en el sistema.
 * - «Resumen del año»: todos los médicos por mes, y Excel con todo.
 *
 * Firestore: `agendaConsultaExterna/<año>__<médico>` (días y meses) y
 * `agendaConsultaExterna/config` (médicos agregados u ocultos). Lo leen y
 * escriben los administradores, la Jefatura de Consulta Externa y la cuenta con
 * el acceso «panel-agenda-ce» (p. ej. Dr. César Cartagena).
 */

import { useEffect, useMemo, useState } from "react";
import {
  collection,
  deleteField,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type FieldValue,
} from "firebase/firestore";
import type { Workbook } from "exceljs";
import { db } from "@/lib/firestore";
import { getDateKey } from "@/lib/periodos";
import { BTN_EXCEL } from "@/components/ui-basicos";
import {
  COLECCION_AGENDA_CE,
  CONFERENCIAS_CE,
  ESPECIALIDADES_CE,
  MEDICOS_CE_BASE,
  MOTIVOS_BLOQUEO,
  NOMBRES_DIA,
  NOMBRES_MES,
  diaSemana,
  diasHabilesDelMes,
  fechasEntre,
  horarioDelDia,
  noLaborablesDelAnio,
  nombreEspecialidad,
  resumenHorario,
  type MedicoCE,
} from "@/lib/agenda-ce";

type MarcaDia = {
  estado: "bloqueado" | "extra";
  motivo: string;
  nota?: string;
  por: string;
  porNombre: string;
  at: string;
};
type MarcaMes = { abierta: boolean; por: string; porNombre: string; at: string };
/** Bloqueo de unas horas dentro del día (p. ej. permiso: entra a las 10:00). */
type RangoHoras = {
  id: string;
  desde: string; // "HH:MM"
  hasta: string; // "HH:MM"
  motivo: string;
  nota?: string;
  por: string;
  porNombre: string;
  at: string;
};
type AgendaDoc = {
  dias: Record<string, MarcaDia>;
  meses: Record<string, MarcaMes>;
  horas: Record<string, RangoHoras[]>;
};
type Config = { extras: MedicoCE[]; ocultos: string[] };

type EstadoDia = "feriado" | "abierto" | "bloqueado" | "extra" | "noatiende";

type Props = {
  isLight: boolean;
  usuario: string;
  nombreUsuario: string;
  /** false = solo ver (modo verificación del admin). */
  puedeEditar: boolean;
  /** Días bloqueados en «Días hábiles» de PULSO. */
  blockedDates: string[];
};

const ANIO_AGENDA = 2027;
/** Horario de la agenda: hay médicos que dan consulta desde las 6:00 a. m. */
const HORA_MIN = "06:00";
const HORA_MAX = "19:00";

/** "07:00" -> "7:00 a. m."; "13:30" -> "1:30 p. m." */
function fmtHora(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h)) return hhmm;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}

export function AgendaConsultaExterna({ isLight, usuario, nombreUsuario, puedeEditar, blockedDates }: Props) {
  const hoy = new Date();
  const anios = useMemo(() => {
    const a = new Set([ANIO_AGENDA, hoy.getFullYear(), hoy.getFullYear() + 1]);
    return [...a].filter((x) => x >= 2026).sort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [anio, setAnio] = useState(hoy.getFullYear() < ANIO_AGENDA ? ANIO_AGENDA : hoy.getFullYear());
  const [mes0, setMes0] = useState(hoy.getFullYear() < ANIO_AGENDA ? 0 : hoy.getMonth());
  const [vista, setVista] = useState<"medico" | "resumen">("medico");
  const [filtroEsp, setFiltroEsp] = useState<string>("todas");
  const [medicoId, setMedicoId] = useState<string>(MEDICOS_CE_BASE[0].id);
  const [docs, setDocs] = useState<Record<string, AgendaDoc>>({});
  const [config, setConfig] = useState<Config>({ extras: [], ocultos: [] });
  const [cargando, setCargando] = useState(true);
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [motivo, setMotivo] = useState(MOTIVOS_BLOQUEO[0]);
  const [nota, setNota] = useState("");
  const [todaEspecialidad, setTodaEspecialidad] = useState(false);
  const [modo, setModo] = useState<"dia" | "horas">("dia");
  const [horaDesde, setHoraDesde] = useState("07:00");
  const [horaHasta, setHoraHasta] = useState("10:00");
  const [rangoDesde, setRangoDesde] = useState("");
  const [rangoHasta, setRangoHasta] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [mostrarAgregar, setMostrarAgregar] = useState(false);
  const [nuevo, setNuevo] = useState({
    nombre: "",
    especialidad: ESPECIALIDADES_CE[0].id,
    dias: [1, 2, 3, 4, 5],
    hora: "",
    actividad: "Consulta externa",
  });

  // --- Datos en vivo -----------------------------------------------------------
  useEffect(() => {
    const q = query(collection(db, COLECCION_AGENDA_CE), where("anio", "==", anio));
    const off = onSnapshot(
      q,
      (snap) => {
        const out: Record<string, AgendaDoc> = {};
        snap.forEach((d) => {
          const data = d.data() as {
            medicoId?: string;
            dias?: AgendaDoc["dias"];
            meses?: AgendaDoc["meses"];
            horas?: AgendaDoc["horas"];
          };
          if (data.medicoId) out[data.medicoId] = { dias: data.dias ?? {}, meses: data.meses ?? {}, horas: data.horas ?? {} };
        });
        setDocs(out);
        setCargando(false);
      },
      () => {
        setError("No se pudo leer la agenda. Revise su conexión o sus permisos.");
        setCargando(false);
      },
    );
    return off;
  }, [anio]);

  useEffect(() => {
    const off = onSnapshot(
      doc(db, COLECCION_AGENDA_CE, "config"),
      (snap) => {
        const d = (snap.data() ?? {}) as Partial<Config>;
        setConfig({ extras: d.extras ?? [], ocultos: d.ocultos ?? [] });
      },
      () => {},
    );
    return off;
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const t = window.setTimeout(() => setAviso(""), 4000);
    return () => window.clearTimeout(t);
  }, [aviso]);

  const medicos = useMemo(
    () =>
      [...MEDICOS_CE_BASE, ...config.extras.map((m) => ({ ...m, agregado: true }))].filter(
        (m) => !config.ocultos.includes(m.id),
      ),
    [config],
  );
  const medicosFiltrados = filtroEsp === "todas" ? medicos : medicos.filter((m) => m.especialidad === filtroEsp);
  const medico = medicos.find((m) => m.id === medicoId) ?? medicos[0];
  const noLab = useMemo(() => noLaborablesDelAnio(anio, blockedDates), [anio, blockedDates]);

  const estadoDe = (m: MedicoCE, f: string): EstadoDia => {
    if (noLab.has(f)) return "feriado";
    const marca = docs[m.id]?.dias?.[f];
    if (marca?.estado === "bloqueado") return "bloqueado";
    if (marca?.estado === "extra") return "extra";
    return horarioDelDia(m, diaSemana(f)).length > 0 ? "abierto" : "noatiende";
  };

  const mesId = (mm: number) => `${anio}-${String(mm + 1).padStart(2, "0")}`;
  const diasMes = useMemo(() => diasHabilesDelMes(anio, mes0), [anio, mes0]);

  // --- Escritura ----------------------------------------------------------------
  const ahora = () => new Date().toISOString();
  const guardarDias = async (
    m: MedicoCE,
    cambios: Record<string, MarcaDia | FieldValue>,
    horas: Record<string, RangoHoras[] | FieldValue> = {},
  ) => {
    await setDoc(
      doc(db, COLECCION_AGENDA_CE, `${anio}__${m.id}`),
      {
        anio,
        medicoId: m.id,
        medicoNombre: m.nombre,
        especialidad: m.especialidad,
        dias: cambios,
        ...(Object.keys(horas).length > 0 ? { horas } : {}),
        actualizadoPor: usuario,
        actualizadoEn: serverTimestamp(),
      },
      { merge: true },
    );
  };

  const aplicar = async (accion: "bloquear" | "abrir") => {
    if (!medico || seleccion.length === 0) return;
    if (accion === "bloquear" && motivo === "Otro" && !nota.trim()) {
      setError("Escriba el detalle del motivo.");
      return;
    }
    const porHoras = accion === "bloquear" && modo === "horas";
    if (porHoras && (!horaDesde || !horaHasta || horaDesde >= horaHasta)) {
      setError("La hora «Desde» debe ser antes que la hora «Hasta».");
      return;
    }
    if (porHoras && (horaDesde < HORA_MIN || horaHasta > HORA_MAX)) {
      setError("Las horas de la agenda van de 6:00 a. m. a 7:00 p. m.");
      return;
    }
    setError("");
    setOcupado(accion);
    const destino = todaEspecialidad ? medicos.filter((x) => x.especialidad === medico.especialidad) : [medico];
    let total = 0;
    try {
      for (const m of destino) {
        const cambios: Record<string, MarcaDia | FieldValue> = {};
        const horas: Record<string, RangoHoras[] | FieldValue> = {};
        for (const f of seleccion) {
          const est = estadoDe(m, f);
          const atiende = horarioDelDia(m, diaSemana(f)).length > 0;
          if (est === "feriado") continue;
          const rangos = docs[m.id]?.horas?.[f] ?? [];
          if (porHoras) {
            // Solo en días que el médico atiende (o con apertura extra).
            if (est !== "abierto" && est !== "extra") continue;
            horas[f] = [
              ...rangos,
              {
                id: `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
                desde: horaDesde,
                hasta: horaHasta,
                motivo,
                nota: nota.trim(),
                por: usuario,
                porNombre: nombreUsuario,
                at: ahora(),
              },
            ].sort((a, b) => a.desde.localeCompare(b.desde));
            total++;
            continue;
          }
          // Bloquear el día completo o abrirlo limpia las horas bloqueadas de ese día.
          if (rangos.length > 0) horas[f] = deleteField();
          if (accion === "abrir" && rangos.length > 0 && (est === "abierto" || est === "extra")) {
            total++;
            continue;
          }
          if (accion === "bloquear") {
            if (est === "abierto") {
              cambios[f] = {
                estado: "bloqueado",
                motivo,
                nota: nota.trim(),
                por: usuario,
                porNombre: nombreUsuario,
                at: ahora(),
              };
            } else if (est === "extra") {
              cambios[f] = deleteField(); // se cierra el día extra
            } else continue;
          } else {
            if (est === "bloqueado") {
              cambios[f] = atiende
                ? deleteField()
                : { estado: "extra", motivo: "Apertura extra", nota: nota.trim(), por: usuario, porNombre: nombreUsuario, at: ahora() };
            } else if (est === "noatiende") {
              cambios[f] = {
                estado: "extra",
                motivo: "Apertura extra",
                nota: nota.trim(),
                por: usuario,
                porNombre: nombreUsuario,
                at: ahora(),
              };
            } else continue;
          }
          total++;
        }
        if (Object.keys(cambios).length > 0 || Object.keys(horas).length > 0) await guardarDias(m, cambios, horas);
      }
      setSeleccion([]);
      setNota("");
      setAviso(
        total === 0
          ? "No había días que cambiar en la selección."
          : `${porHoras ? `Horas bloqueadas (${fmtHora(horaDesde)} a ${fmtHora(horaHasta)})` : accion === "bloquear" ? "Bloqueado" : "Abierto"}: ${total} día${total === 1 ? "" : "s"}${destino.length > 1 ? ` en ${destino.length} médicos` : ""}.`,
      );
    } catch {
      setError("No se pudo guardar. Revise su conexión o sus permisos.");
    } finally {
      setOcupado("");
    }
  };

  const quitarRango = async (m: MedicoCE, f: string, id: string) => {
    setOcupado(`r${id}`);
    try {
      const resto = (docs[m.id]?.horas?.[f] ?? []).filter((r) => r.id !== id);
      await guardarDias(m, {}, { [f]: resto.length > 0 ? resto : deleteField() });
    } catch {
      setError("No se pudo guardar. Revise su conexión o sus permisos.");
    } finally {
      setOcupado("");
    }
  };

  const quitarMarca = async (m: MedicoCE, f: string) => {
    setOcupado(`q${f}`);
    try {
      await guardarDias(m, { [f]: deleteField() });
    } catch {
      setError("No se pudo guardar. Revise su conexión o sus permisos.");
    } finally {
      setOcupado("");
    }
  };

  const marcarMes = async (m: MedicoCE, mm: number, abierta: boolean) => {
    setOcupado(`mes${mm}`);
    try {
      await setDoc(
        doc(db, COLECCION_AGENDA_CE, `${anio}__${m.id}`),
        {
          anio,
          medicoId: m.id,
          medicoNombre: m.nombre,
          especialidad: m.especialidad,
          meses: {
            [mesId(mm)]: abierta
              ? { abierta: true, por: usuario, porNombre: nombreUsuario, at: ahora() }
              : deleteField(),
          },
          actualizadoPor: usuario,
          actualizadoEn: serverTimestamp(),
        },
        { merge: true },
      );
    } catch {
      setError("No se pudo guardar. Revise su conexión o sus permisos.");
    } finally {
      setOcupado("");
    }
  };

  const guardarConfig = async (c: Config) => {
    setOcupado("config");
    try {
      await setDoc(
        doc(db, COLECCION_AGENDA_CE, "config"),
        { extras: c.extras, ocultos: c.ocultos, actualizadoPor: usuario, actualizadoEn: serverTimestamp() },
        { merge: true },
      );
      return true;
    } catch {
      setError("No se pudo guardar. Revise su conexión o sus permisos.");
      return false;
    } finally {
      setOcupado("");
    }
  };

  const agregarMedico = async () => {
    const nombre = nuevo.nombre.trim();
    if (!nombre || !nuevo.hora.trim() || nuevo.dias.length === 0) {
      setError("Complete nombre, días y horario del médico.");
      return;
    }
    const base = nombre
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/^(dra?\.?\s+)/, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
    const id = `x-${base}-${Date.now().toString(36).slice(-4)}`;
    const m: MedicoCE = {
      id,
      nombre,
      especialidad: nuevo.especialidad,
      horario: [{ dias: [...nuevo.dias].sort(), hora: nuevo.hora.trim(), actividad: nuevo.actividad.trim() || "Consulta externa" }],
    };
    const ok = await guardarConfig({ ...config, extras: [...config.extras, m] });
    if (ok) {
      setMedicoId(id);
      setMostrarAgregar(false);
      setNuevo({ ...nuevo, nombre: "", hora: "" });
      setAviso("Médico agregado.");
    }
  };

  const ocultarMedico = async (m: MedicoCE) => {
    const ok = await guardarConfig(
      m.agregado
        ? { ...config, extras: config.extras.filter((x) => x.id !== m.id) }
        : { ...config, ocultos: [...config.ocultos, m.id] },
    );
    if (ok) {
      setMedicoId(medicos.find((x) => x.id !== m.id)?.id ?? MEDICOS_CE_BASE[0].id);
      setAviso("Médico quitado de la lista.");
    }
  };

  // --- Selección de días -------------------------------------------------------
  const tocarDia = (f: string) => {
    if (!puedeEditar) return;
    setSeleccion((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f]));
  };
  const seleccionarRango = () => {
    const fechas = fechasEntre(rangoDesde, rangoHasta).filter((f) => {
      const wd = diaSemana(f);
      return wd <= 5 && !noLab.has(f);
    });
    if (fechas.length === 0) {
      setError("El rango no tiene días hábiles.");
      return;
    }
    setError("");
    setSeleccion(fechas);
    const [y, mm] = fechas[0].split("-").map(Number);
    if (y === anio) setMes0(mm - 1);
  };

  // --- Excel ---------------------------------------------------------------------
  const descargarExcel = async () => {
    setOcupado("excel");
    try {
      const mod = (await import("exceljs")) as unknown as {
        default?: { Workbook: new () => Workbook };
        Workbook?: new () => Workbook;
      };
      const Ctor = mod.default?.Workbook ?? mod.Workbook;
      if (!Ctor) throw new Error("exceljs");
      const wb = new Ctor();
      wb.creator = "PULSO - Hospital Nacional El Salvador";
      const encabezado = (ws: ReturnType<Workbook["addWorksheet"]>, titulo: string, cols: string[], anchos: number[]) => {
        ws.addRow([`HOSPITAL NACIONAL EL SALVADOR · CONSULTA EXTERNA · ${titulo} ${anio}`]).font = { bold: true, size: 13 };
        ws.addRow([]);
        const h = ws.addRow(cols);
        h.font = { bold: true, color: { argb: "FFFFFFFF" } };
        h.eachCell((c) => {
          c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F3B63" } };
        });
        anchos.forEach((w, i) => (ws.getColumn(i + 1).width = w));
      };

      const ws1 = wb.addWorksheet("Bloqueos y aperturas");
      encabezado(
        ws1,
        "BLOQUEOS Y APERTURAS DE AGENDA",
        ["ESPECIALIDAD", "MÉDICO", "FECHA", "DÍA", "ESTADO", "MOTIVO", "DETALLE", "REGISTRADO POR"],
        [22, 42, 13, 12, 34, 26, 34, 28],
      );
      for (const m of medicos) {
        const dias = Object.entries(docs[m.id]?.dias ?? {}).sort(([a], [b]) => a.localeCompare(b));
        for (const [f, d] of dias) {
          const [y, mm, dd] = f.split("-");
          ws1.addRow([
            nombreEspecialidad(m.especialidad),
            m.nombre,
            `${dd}/${mm}/${y}`,
            NOMBRES_DIA[diaSemana(f)],
            d.estado === "bloqueado" ? "Bloqueado" : "Apertura extra",
            d.motivo,
            d.nota ?? "",
            d.porNombre || d.por,
          ]);
        }
        const horas = Object.entries(docs[m.id]?.horas ?? {}).sort(([a], [b]) => a.localeCompare(b));
        for (const [f, lista] of horas) {
          const [y, mm, dd] = f.split("-");
          for (const r of lista) {
            ws1.addRow([
              nombreEspecialidad(m.especialidad),
              m.nombre,
              `${dd}/${mm}/${y}`,
              NOMBRES_DIA[diaSemana(f)],
              `Horas bloqueadas ${fmtHora(r.desde)} a ${fmtHora(r.hasta)}`,
              r.motivo,
              r.nota ?? "",
              r.porNombre || r.por,
            ]);
          }
        }
      }

      const ws2 = wb.addWorksheet("Apertura por mes");
      encabezado(ws2, "AGENDA ABIERTA POR MES", ["ESPECIALIDAD", "MÉDICO", ...NOMBRES_MES.map((n) => n.slice(0, 3).toUpperCase())], [22, 42, ...NOMBRES_MES.map(() => 8)]);
      for (const m of medicos) {
        ws2.addRow([
          nombreEspecialidad(m.especialidad),
          m.nombre,
          ...NOMBRES_MES.map((_, i) => {
            const b = Object.keys(docs[m.id]?.dias ?? {}).filter(
              (f) => f.startsWith(mesId(i)) && docs[m.id].dias[f].estado === "bloqueado",
            ).length;
            return `${docs[m.id]?.meses?.[mesId(i)]?.abierta ? "Sí" : "No"}${b ? ` (${b}B)` : ""}`;
          }),
        ]);
      }

      const ws3 = wb.addWorksheet("Horarios");
      encabezado(ws3, "HORARIOS DE MÉDICOS ESPECIALISTAS", ["ESPECIALIDAD", "MÉDICO", "DÍAS", "HORARIO", "ACTIVIDAD"], [22, 42, 34, 24, 32]);
      for (const m of medicos) {
        for (const b of m.horario) {
          ws3.addRow([nombreEspecialidad(m.especialidad), m.nombre, b.dias.map((x) => NOMBRES_DIA[x]).join(", "), b.hora, b.actividad]);
        }
      }
      ws3.addRow([]);
      ws3.addRow(["Conferencias semanales (no agendar pacientes en ese horario)"]).font = { bold: true };
      for (const c of CONFERENCIAS_CE) ws3.addRow([nombreEspecialidad(c.especialidad), "", NOMBRES_DIA[c.dia], c.hora, "Conferencia"]);
      ws3.addRow([]);
      ws3.addRow(["Días no laborables"]).font = { bold: true };
      for (const [f, n] of [...noLab.entries()].sort(([a], [b]) => a.localeCompare(b))) {
        if (diaSemana(f) > 5) continue;
        const [y, mm, dd] = f.split("-");
        ws3.addRow(["", n, `${dd}/${mm}/${y}`]);
      }

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Agenda-Consulta-Externa-${anio}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setError("No se pudo generar el Excel.");
    } finally {
      setOcupado("");
    }
  };

  // --- Estilos ---------------------------------------------------------------------
  const tarjeta = isLight ? "border border-[#cdd7e4] bg-[#e9eef5] text-slate-900" : "border border-white/10 bg-[#202c41] text-slate-100";
  const sub = isLight ? "text-slate-500" : "text-slate-400";
  const titulo = isLight ? "text-slate-900" : "text-white";
  const input = `w-full rounded-xl px-3 py-2 text-sm outline-none transition focus:border-teal-400/60 disabled:opacity-60 ${
    isLight
      ? "border border-[#c9d4e2] bg-[#f1f4f8] text-slate-900 placeholder:text-slate-500"
      : "border border-white/[0.08] bg-white/[0.035] text-white placeholder:text-slate-500"
  }`;
  const desplegable = `${input} ${
    isLight ? "[&_option]:bg-white [&_option]:text-slate-900" : "[&_option]:bg-[#22487f] [&_option]:text-white"
  }`;
  const etiqueta = `mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] ${sub}`;
  const btnSec = `rounded-xl px-3 py-2 text-sm font-semibold transition disabled:opacity-50 ${
    isLight
      ? "border border-[#c9d4e2] bg-[#f1f4f8] text-slate-700 hover:bg-[#e3e9f1]"
      : "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]"
  }`;
  // Botones de acción (sin rojos: no se ven en el fondo azul). Principal sólido y
  // contorno, con buen contraste en modo oscuro y claro.
  const btnPrincipal = `rounded-xl px-4 py-2 text-sm font-bold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${
    isLight ? "bg-[#1B3A6B] text-white hover:bg-[#244a85]" : "bg-[#F5F7FA] text-[#1B3A6B] hover:bg-white"
  }`;
  const btnContorno = `rounded-xl border-2 px-4 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
    isLight
      ? "border-[#1B3A6B] bg-transparent text-[#1B3A6B] hover:bg-[#dbe3ee]"
      : "border-[#F5F7FA]/85 bg-transparent text-[#F5F7FA] hover:bg-white/10"
  }`;
  const caja = isLight ? "border-[#cdd7e4] bg-[#e1e8f1]" : "border-white/[0.07] bg-white/[0.02]";
  const chip = (activo: boolean) =>
    `rounded-full px-3 py-1 text-xs font-semibold transition ${
      activo
        ? isLight
          ? "bg-[#1B3A6B] text-white ring-1 ring-inset ring-[#1B3A6B]"
          : "bg-[#F5F7FA] text-[#1B3A6B] ring-1 ring-inset ring-white"
        : isLight
          ? "bg-[#dbe3ee] text-slate-700 hover:bg-[#cfd9e6]"
          : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
    }`;
  const colorDia: Record<EstadoDia, string> = {
    feriado: isLight ? "border-[#cdd7e4] bg-[#d9e0e9] text-slate-500" : "border-white/[0.05] bg-white/[0.02] text-slate-500",
    noatiende: isLight ? "border-[#cdd7e4] bg-[#eef2f7] text-slate-500" : "border-white/[0.06] bg-transparent text-slate-500",
    // Abierta: azul de PULSO (#2F6FB5 / #9DB4D3), en armonía con el fondo azul.
    abierto: isLight
      ? "border-[#2F6FB5]/45 bg-[#cfdff2] text-[#1B3A6B]"
      : "border-[#B3C6E0]/60 bg-[#4A8AD4]/40 text-[#F5F7FA]",
    bloqueado: `border-rose-500/50 bg-rose-500/15 ${isLight ? "text-rose-600" : "text-rose-100"}`,
    // Apertura extra: lavanda, para distinguirla de la apertura normal.
    extra: isLight
      ? "border-[#8B7BE0]/60 bg-[#ECE8FD] text-[#4C3D9E]"
      : "border-[#B8A9F0]/60 bg-[#8B7BE0]/30 text-[#F1EEFF]",
  };
  const textoEstado: Record<EstadoDia, string> = {
    feriado: "No laborable",
    noatiende: "No atiende",
    abierto: "Abierta",
    bloqueado: "Bloqueada",
    extra: "Apertura extra",
  };
  const tonoTexto = (e: EstadoDia) =>
    isLight
      ? ""
      : e === "abierto"
        ? "text-[#D6E4F5]"
        : e === "bloqueado"
          ? "text-rose-200"
          : e === "extra"
            ? "text-[#E2DCFF]"
            : "";

  // --- Conteos -------------------------------------------------------------------
  const conteoMes = (m: MedicoCE, mm: number) => {
    let abiertos = 0;
    let bloqueados = 0;
    let parciales = 0;
    for (const f of diasHabilesDelMes(anio, mm)) {
      const e = estadoDe(m, f);
      if (e === "abierto" || e === "extra") {
        abiertos++;
        if ((docs[m.id]?.horas?.[f] ?? []).length > 0) parciales++;
      }
      if (e === "bloqueado") bloqueados++;
    }
    return { abiertos, bloqueados, parciales };
  };
  const diasHabilesAnio = useMemo(() => {
    let n = 0;
    for (let mm = 0; mm < 12; mm++) n += diasHabilesDelMes(anio, mm).filter((f) => !noLab.has(f)).length;
    return n;
  }, [anio, noLab]);

  const marcasMedico = medico
    ? Object.entries(docs[medico.id]?.dias ?? {}).sort(([a], [b]) => a.localeCompare(b))
    : [];
  const horasMedico = medico
    ? Object.entries(docs[medico.id]?.horas ?? {})
        .sort(([a], [b]) => a.localeCompare(b))
        .flatMap(([f, lista]) => lista.map((r) => ({ f, r })))
    : [];
  const mesMarcado = medico ? docs[medico.id]?.meses?.[mesId(mes0)] : undefined;
  const conferencia = medico ? CONFERENCIAS_CE.filter((c) => c.especialidad === medico.especialidad) : [];
  const primerDia = diasMes.length ? diaSemana(diasMes[0]) : 1;
  const hoyKey = getDateKey(hoy);

  return (
    <section id="panel-agenda-ce" className={`rounded-[24px] p-5 ${tarjeta}`}>
      {/* ---- Encabezado ---- */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${sub}`}>Consulta Externa · Médicos especialistas</p>
          <h2 className={`mt-1 text-xl font-semibold ${titulo}`}>Agenda de Consulta Externa {anio}</h2>
          <p className={`mt-1 max-w-2xl text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            Toque los días del médico y márquelos como bloqueados (con su motivo) o abiertos. Sábados, domingos, asuetos y
            vacaciones institucionales no se trabajan. {diasHabilesAnio} días hábiles en {anio}.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="block w-28">
            <span className={etiqueta}>Año</span>
            <select
              className={desplegable}
              value={anio}
              onChange={(e) => {
                setAnio(Number(e.target.value));
                setCargando(true);
                setSeleccion([]);
              }}
            >
              {anios.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!!ocupado}
            onClick={() => void descargarExcel()}
            className={isLight ? btnContorno : `${BTN_EXCEL} rounded-xl px-3 py-2 text-sm font-semibold transition disabled:opacity-50`}
          >
            {ocupado === "excel" ? "Procesando…" : "Descargar Excel"}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={chip(vista === "medico")} onClick={() => setVista("medico")}>
          Por médico
        </button>
        <button type="button" className={chip(vista === "resumen")} onClick={() => setVista("resumen")}>
          Resumen del año
        </button>
        {!puedeEditar ? <span className={`self-center text-xs ${sub}`}>Solo lectura</span> : null}
        {cargando ? <span className={`self-center text-xs ${sub}`}>Cargando…</span> : null}
      </div>

      {error ? (
        <p className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-500">{error}</p>
      ) : null}
      {aviso ? (
        <p className="mt-4 rounded-xl border border-teal-400/40 bg-teal-500/10 px-3 py-2 text-sm text-teal-600">{aviso}</p>
      ) : null}

      {/* ---- Filtro por especialidad ---- */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        <button type="button" className={chip(filtroEsp === "todas")} onClick={() => setFiltroEsp("todas")}>
          Todas
        </button>
        {ESPECIALIDADES_CE.map((e) => {
          const n = medicos.filter((m) => m.especialidad === e.id).length;
          return (
            <button
              key={e.id}
              type="button"
              className={chip(filtroEsp === e.id)}
              onClick={() => {
                setFiltroEsp(e.id);
                const primero = medicos.find((m) => m.especialidad === e.id);
                if (primero) setMedicoId(primero.id);
              }}
            >
              {e.nombre} · {n}
            </button>
          );
        })}
      </div>

      {vista === "resumen" ? (
        /* ================= RESUMEN DEL AÑO ================= */
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr className={sub}>
                <th className="sticky left-0 px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-wider">Médico</th>
                {NOMBRES_MES.map((n) => (
                  <th key={n} className="px-1 py-2 text-center text-[11px] font-semibold uppercase">
                    {n.slice(0, 3)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {medicosFiltrados.map((m) => (
                <tr key={m.id} className={isLight ? "border-t border-slate-100" : "border-t border-white/5"}>
                  <td className="px-2 py-1.5">
                    <p className={`font-semibold ${titulo}`}>{m.nombre}</p>
                    <p className={`text-[11px] ${sub}`}>{nombreEspecialidad(m.especialidad)}</p>
                  </td>
                  {NOMBRES_MES.map((n, mm) => {
                    const c = conteoMes(m, mm);
                    const abierta = !!docs[m.id]?.meses?.[mesId(mm)]?.abierta;
                    return (
                      <td key={n} className="px-0.5 py-1">
                        <button
                          type="button"
                          title={`${n}: ${abierta ? "agenda abierta" : "pendiente de abrir"} · ${c.abiertos} días de atención · ${c.bloqueados} bloqueados`}
                          onClick={() => {
                            setMedicoId(m.id);
                            setMes0(mm);
                            setVista("medico");
                            setSeleccion([]);
                          }}
                          className={`w-full rounded-lg border px-1 py-1.5 text-center text-[11px] font-semibold ${
                            abierta
                              ? isLight
                                ? "border-[#2F6FB5]/45 bg-[#cfdff2] text-[#1B3A6B]"
                                : "border-[#B3C6E0]/60 bg-[#4A8AD4]/40 text-[#F5F7FA]"
                              : isLight
                                ? "border-[#cdd7e4] bg-[#eef2f7] text-slate-500"
                                : "border-white/10 bg-white/[0.03] text-slate-400"
                          }`}
                        >
                          {abierta ? "✓" : "—"}
                          <span className="block text-[10px] font-normal">
                            {c.abiertos}d{c.bloqueados ? <span className="text-rose-500"> · {c.bloqueados}B</span> : null}
                            {c.parciales ? <span className="text-amber-500"> · {c.parciales}H</span> : null}
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className={`mt-2 text-xs ${sub}`}>
            ✓ = agenda del mes abierta · — = pendiente de abrir · «d» = días de atención · «B» = días bloqueados · «H» = días con horas bloqueadas. Toque una
            celda para ir al calendario.
          </p>
        </div>
      ) : (
        /* ================= POR MÉDICO ================= */
        <div className="mt-4 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Lista de médicos */}
          <div className="space-y-1.5">
            {medicosFiltrados.map((m) => {
              const bloqueados = Object.values(docs[m.id]?.dias ?? {}).filter((d) => d.estado === "bloqueado").length;
              const activo = medico?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMedicoId(m.id);
                    setSeleccion([]);
                  }}
                  className={`block w-full rounded-xl border px-3 py-2 text-left transition ${
                    activo
                      ? isLight
                        ? "border-[#1B3A6B]/60 bg-[#cfdff2]"
                        : "border-[#B3C6E0]/70 bg-[#4A8AD4]/30"
                      : isLight
                        ? "border-[#cdd7e4] hover:bg-[#dfe6ef]"
                        : "border-white/[0.07] hover:bg-white/[0.04]"
                  }`}
                >
                  <p className={`text-sm font-semibold ${titulo}`}>{m.nombre}</p>
                  <p className={`text-[11px] ${sub}`}>
                    {nombreEspecialidad(m.especialidad)}
                    {bloqueados ? <span className="text-rose-500"> · {bloqueados} bloqueados</span> : null}
                  </p>
                </button>
              );
            })}
            {medicosFiltrados.length === 0 ? (
              <p className={`rounded-xl border px-3 py-2 text-sm ${caja} ${sub}`}>Sin médicos en esta especialidad.</p>
            ) : null}
            {puedeEditar ? (
              <button type="button" className={`${btnSec} w-full`} onClick={() => setMostrarAgregar((v) => !v)}>
                {mostrarAgregar ? "Cancelar" : "+ Agregar médico"}
              </button>
            ) : null}
            {mostrarAgregar && puedeEditar ? (
              <div className={`space-y-2 rounded-xl border p-3 ${caja}`}>
                <label className="block">
                  <span className={etiqueta}>Nombre</span>
                  <input className={input} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} placeholder="Dr. ..." />
                </label>
                <label className="block">
                  <span className={etiqueta}>Especialidad</span>
                  <select className={desplegable} value={nuevo.especialidad} onChange={(e) => setNuevo({ ...nuevo, especialidad: e.target.value })}>
                    {ESPECIALIDADES_CE.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                <div>
                  <span className={etiqueta}>Días que atiende</span>
                  <div className="flex flex-wrap gap-1">
                    {[1, 2, 3, 4, 5].map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={chip(nuevo.dias.includes(d))}
                        onClick={() =>
                          setNuevo({ ...nuevo, dias: nuevo.dias.includes(d) ? nuevo.dias.filter((x) => x !== d) : [...nuevo.dias, d] })
                        }
                      >
                        {NOMBRES_DIA[d].slice(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block">
                  <span className={etiqueta}>Horario</span>
                  <input className={input} value={nuevo.hora} onChange={(e) => setNuevo({ ...nuevo, hora: e.target.value })} placeholder="7:00 – 11:00 a. m." />
                </label>
                <label className="block">
                  <span className={etiqueta}>Actividad</span>
                  <input className={input} value={nuevo.actividad} onChange={(e) => setNuevo({ ...nuevo, actividad: e.target.value })} />
                </label>
                <button
                  type="button"
                  disabled={!!ocupado}
                  onClick={() => void agregarMedico()}
                  className={`${btnPrincipal} w-full`}
                >
                  Guardar médico
                </button>
              </div>
            ) : null}
          </div>

          {/* Calendario del médico */}
          {medico ? (
            <div className="min-w-0 space-y-4">
              <div className={`rounded-2xl border p-4 ${caja}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className={`text-lg font-semibold ${titulo}`}>{medico.nombre}</p>
                    <p className={`text-sm ${sub}`}>{nombreEspecialidad(medico.especialidad)}</p>
                  </div>
                  {puedeEditar ? (
                    <button
                      type="button"
                      className={`${btnSec} text-xs`}
                      disabled={!!ocupado}
                      onClick={() => {
                        if (window.confirm(`¿Quitar a ${medico.nombre} de la lista de la agenda?`)) void ocultarMedico(medico);
                      }}
                    >
                      Quitar de la lista
                    </button>
                  ) : null}
                </div>
                <ul className="mt-2 space-y-0.5 text-sm">
                  {medico.horario.map((b, i) => (
                    <li key={i}>
                      <span className="font-semibold">{b.dias.map((d) => NOMBRES_DIA[d]).join(", ")}</span> · {b.hora} ·{" "}
                      <span className={sub}>{b.actividad}</span>
                    </li>
                  ))}
                  {conferencia.map((c, i) => (
                    <li key={`c${i}`} className="text-amber-600">
                      Conferencia de {nombreEspecialidad(c.especialidad)}: {NOMBRES_DIA[c.dia]} {c.hora} (no agendar pacientes)
                    </li>
                  ))}
                </ul>
                <p className={`mt-1 text-[11px] ${sub}`}>{resumenHorario(medico)}</p>
              </div>

              {/* Mes */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button type="button" className={btnSec} disabled={mes0 === 0} onClick={() => setMes0(mes0 - 1)} aria-label="Mes anterior">
                    ◀
                  </button>
                  <p className={`w-36 text-center text-base font-semibold ${titulo}`}>
                    {NOMBRES_MES[mes0]} {anio}
                  </p>
                  <button type="button" className={btnSec} disabled={mes0 === 11} onClick={() => setMes0(mes0 + 1)} aria-label="Mes siguiente">
                    ▶
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      mesMarcado?.abierta
                        ? isLight
                          ? "bg-[#DCE8F7] text-[#1B3A6B]"
                          : "bg-[#2F6FB5]/40 text-[#F5F7FA]"
                        : "bg-amber-500/15 text-amber-600"
                    }`}
                    title={mesMarcado?.abierta ? `Marcada por ${mesMarcado.porNombre || mesMarcado.por}` : ""}
                  >
                    {mesMarcado?.abierta
                      ? `Agenda de ${NOMBRES_MES[mes0].toLowerCase()} abierta · ${new Date(mesMarcado.at).toLocaleDateString("es-SV")}`
                      : `Agenda de ${NOMBRES_MES[mes0].toLowerCase()} pendiente de abrir`}
                  </span>
                  {puedeEditar ? (
                    <button
                      type="button"
                      disabled={!!ocupado}
                      className={mesMarcado?.abierta ? btnContorno : btnPrincipal}
                      onClick={() => void marcarMes(medico, mes0, !mesMarcado?.abierta)}
                    >
                      {mesMarcado?.abierta ? "Volver a pendiente" : "Marcar mes abierto"}
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Calendario lunes a viernes */}
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((d) => (
                  <p key={d} className={`text-center text-[11px] font-semibold uppercase tracking-wider ${sub}`}>
                    {NOMBRES_DIA[d].slice(0, 3)}
                  </p>
                ))}
                {Array.from({ length: primerDia - 1 }).map((_, i) => (
                  <div key={`v${i}`} />
                ))}
                {diasMes.map((f) => {
                  const e = estadoDe(medico, f);
                  const marca = docs[medico.id]?.dias?.[f];
                  const rangos = e === "abierto" || e === "extra" ? (docs[medico.id]?.horas?.[f] ?? []) : [];
                  const bloques = horarioDelDia(medico, diaSemana(f));
                  const sel = seleccion.includes(f);
                  const tocable = puedeEditar && e !== "feriado";
                  return (
                    <button
                      key={f}
                      type="button"
                      disabled={!tocable}
                      onClick={() => tocarDia(f)}
                      title={
                        e === "feriado"
                          ? noLab.get(f)
                          : rangos.length > 0
                            ? rangos.map((r) => `Bloqueado ${fmtHora(r.desde)} a ${fmtHora(r.hasta)}: ${r.motivo}${r.nota ? ` (${r.nota})` : ""}`).join(" · ")
                            : marca
                            ? `${marca.motivo}${marca.nota ? ` · ${marca.nota}` : ""} · ${marca.porNombre || marca.por}`
                            : bloques.map((b) => `${b.hora} ${b.actividad}`).join(" · ")
                      }
                      className={`min-h-[72px] rounded-xl border p-1.5 text-left transition-[filter] ${colorDia[e]} ${
                        rangos.length > 0 ? "border-amber-400/70" : ""
                      } ${
                        sel ? (isLight ? "ring-2 ring-[#1B3A6B]" : "ring-2 ring-[#F5F7FA]") : ""
                      } ${tocable ? "hover:brightness-110" : "cursor-default"} ${f === hoyKey ? "outline outline-1 outline-amber-400" : ""}`}
                    >
                      <span className="flex items-center justify-between">
                        <span className="text-sm font-bold">{Number(f.slice(8))}</span>
                        {sel ? <span className="text-[11px] font-bold">✓</span> : null}
                      </span>
                      <span className={`mt-0.5 block text-[10px] font-semibold leading-tight ${tonoTexto(e)}`}>
                        {e === "feriado" ? noLab.get(f) : textoEstado[e]}
                      </span>
                      {e === "bloqueado" && marca ? (
                        <span className={`block text-[10px] leading-tight ${tonoTexto(e)}`}>{marca.motivo}</span>
                      ) : null}
                      {e === "abierto" && rangos.length === 0 ? (
                        <span className={`hidden text-[10px] leading-tight sm:block ${tonoTexto(e)}`}>{bloques[0]?.hora}</span>
                      ) : null}
                      {rangos.map((r) => (
                        <span
                          key={r.id}
                          className={`mt-0.5 block rounded px-1 text-[10px] font-semibold leading-tight ${
                            isLight ? "bg-amber-100 text-amber-800" : "bg-amber-400/20 text-amber-100"
                          }`}
                        >
                          ⏱ {fmtHora(r.desde).replace(" a. m.", "a").replace(" p. m.", "p")}–
                          {fmtHora(r.hasta).replace(" a. m.", "a").replace(" p. m.", "p")}
                        </span>
                      ))}
                    </button>
                  );
                })}
              </div>
              <div className={`flex flex-wrap gap-3 text-[11px] ${sub}`}>
                {(
                  [
                    ["abierto", "Abierta (día que atiende)"],
                    ["bloqueado", "Bloqueada"],
                    ["extra", "Apertura extra"],
                    ["noatiende", "No atiende / no laborable"],
                  ] as [EstadoDia, string][]
                ).map(([e, t]) => (
                  <span key={e} className="inline-flex items-center gap-1.5">
                    <span className={`inline-block h-3 w-3 rounded border ${colorDia[e]}`} />
                    {t}
                  </span>
                ))}
                <span>⏱ Horas bloqueadas (el resto del día sigue abierto)</span>
              </div>

              {/* Acciones */}
              {puedeEditar ? (
                <div className={`space-y-3 rounded-2xl border p-4 ${caja}`}>
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="block">
                      <span className={etiqueta}>Desde</span>
                      <input type="date" className={input} value={rangoDesde} onChange={(e) => setRangoDesde(e.target.value)} />
                    </label>
                    <label className="block">
                      <span className={etiqueta}>Hasta</span>
                      <input type="date" className={input} value={rangoHasta} onChange={(e) => setRangoHasta(e.target.value)} />
                    </label>
                    <button type="button" className={btnSec} onClick={seleccionarRango}>
                      Seleccionar rango
                    </button>
                    {seleccion.length > 0 ? (
                      <button type="button" className={btnSec} onClick={() => setSeleccion([])}>
                        Limpiar selección
                      </button>
                    ) : null}
                  </div>
                  <p className={`text-sm ${titulo}`}>
                    {seleccion.length === 0
                      ? "Toque uno o varios días del calendario, o elija un rango."
                      : `${seleccion.length} día${seleccion.length === 1 ? "" : "s"} seleccionado${seleccion.length === 1 ? "" : "s"}.`}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={etiqueta + " mb-0"}>Bloquear</span>
                    <button type="button" className={chip(modo === "dia")} onClick={() => setModo("dia")}>
                      Día completo
                    </button>
                    <button type="button" className={chip(modo === "horas")} onClick={() => setModo("horas")}>
                      Solo unas horas
                    </button>
                  </div>
                  {modo === "horas" ? (
                    <div className="flex flex-wrap items-end gap-2">
                      <label className="block">
                        <span className={etiqueta}>Bloquear desde</span>
                        <input type="time" step={900} min={HORA_MIN} max={HORA_MAX} className={input} value={horaDesde} onChange={(e) => setHoraDesde(e.target.value)} />
                      </label>
                      <label className="block">
                        <span className={etiqueta}>Hasta</span>
                        <input type="time" step={900} min={HORA_MIN} max={HORA_MAX} className={input} value={horaHasta} onChange={(e) => setHoraHasta(e.target.value)} />
                      </label>
                      <p className={`pb-2 text-xs ${sub}`}>
                        Horario de la agenda: 6:00 a. m. a 7:00 p. m. Ej.: su turno es de 7:00 a. m. y tiene permiso para
                        entrar a las 10:00 → bloquee de 7:00 a 10:00.
                      </p>
                    </div>
                  ) : null}
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="block">
                      <span className={etiqueta}>Motivo del bloqueo</span>
                      <select className={desplegable} value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                        {MOTIVOS_BLOQUEO.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className={etiqueta}>Detalle (opcional)</span>
                      <input className={input} value={nota} maxLength={200} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: congreso en Guatemala" />
                    </label>
                  </div>
                  <label className={`flex items-center gap-2 text-sm ${titulo}`}>
                    <input type="checkbox" checked={todaEspecialidad} onChange={(e) => setTodaEspecialidad(e.target.checked)} />
                    Aplicar a todos los médicos de {nombreEspecialidad(medico.especialidad)}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!!ocupado || seleccion.length === 0}
                      onClick={() => void aplicar("bloquear")}
                      className={`${btnPrincipal} inline-flex items-center gap-1.5`}
                    >
                      <span aria-hidden="true">🔒</span>
                      {ocupado === "bloquear" ? "Guardando…" : modo === "horas" ? "Bloquear horas" : "Bloquear día"}
                    </button>
                    <button
                      type="button"
                      disabled={!!ocupado || seleccion.length === 0}
                      onClick={() => void aplicar("abrir")}
                      className={`${btnContorno} inline-flex items-center gap-1.5`}
                    >
                      <span aria-hidden="true">🔓</span>
                      {ocupado === "abrir" ? "Guardando…" : "Abrir"}
                    </button>
                  </div>
                  <p className={`text-[11px] ${sub}`}>
                    «Bloquear día» cierra los días que el médico atiende. «Bloquear horas» cierra solo ese rango y el resto
                    del día sigue abierto. «Abrir» quita los bloqueos (del día y de horas); en un día que el médico no
                    atiende, lo abre como apertura extra.
                  </p>
                </div>
              ) : null}

              {/* Lista de marcas del año */}
              <div>
                <p className={`text-sm font-semibold ${titulo}`}>Bloqueos y aperturas extra de {anio}</p>
                {marcasMedico.length === 0 && horasMedico.length === 0 ? (
                  <p className={`mt-1 text-sm ${sub}`}>Ninguno: la agenda sigue el horario normal.</p>
                ) : (
                  <ul className="mt-2 space-y-1">
                    {marcasMedico.map(([f, d]) => {
                      const [y, mm, dd] = f.split("-");
                      return (
                        <li key={f} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-sm ${caja}`}>
                          <span>
                            <span className={d.estado === "bloqueado" ? "font-semibold text-rose-500" : isLight ? "font-semibold text-[#4C3D9E]" : "font-semibold text-[#C9BEF7]"}>
                              {d.estado === "bloqueado" ? "Bloqueado" : "Apertura extra"}
                            </span>{" "}
                            · {NOMBRES_DIA[diaSemana(f)]} {dd}/{mm}/{y} · {d.motivo}
                            {d.nota ? ` · ${d.nota}` : ""}
                            <span className={`ml-1 text-[11px] ${sub}`}>({d.porNombre || d.por})</span>
                          </span>
                          {puedeEditar ? (
                            <button
                              type="button"
                              className={`${btnSec} px-2 py-1 text-xs`}
                              disabled={!!ocupado}
                              onClick={() => void quitarMarca(medico, f)}
                            >
                              Quitar
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                    {horasMedico.map(({ f, r }) => {
                      const [y, mm, dd] = f.split("-");
                      return (
                        <li key={r.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-sm ${caja}`}>
                          <span>
                            <span className="font-semibold text-amber-500">
                              Horas bloqueadas {fmtHora(r.desde)} a {fmtHora(r.hasta)}
                            </span>{" "}
                            · {NOMBRES_DIA[diaSemana(f)]} {dd}/{mm}/{y} · {r.motivo}
                            {r.nota ? ` · ${r.nota}` : ""}
                            <span className={`ml-1 text-[11px] ${sub}`}>({r.porNombre || r.por})</span>
                          </span>
                          {puedeEditar ? (
                            <button
                              type="button"
                              className={`${btnSec} px-2 py-1 text-xs`}
                              disabled={!!ocupado}
                              onClick={() => void quitarRango(medico, f, r.id)}
                            >
                              Quitar
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
