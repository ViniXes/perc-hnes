"use client";

/**
 * ESDOMED SERVICES > ADMINISTRATIVO (solo administradores).
 *
 * Vista de SOLO LECTURA de lo administrativo que vive en ESDOMED services:
 * plan de trabajo del mes (ESDOMED u otras áreas), trámites de personal,
 * vacaciones programadas e inconsistencias de marcación. Los datos se piden a
 * /api/services/administrativo, que verifica que quien llama sea admin y agrega
 * la llave de integración en el servidor. Las celdas del plan se pueden editar
 * (accion "guardarPlan"): cada cambio viaja con lo que había, y si otra persona
 * cambió la celda, Services no guarda nada y avisa.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { auth } from "@/lib/firebase";

type Horario = { codigo: string; tipo: string; entrada: string; salida: string; horas: number };
type Marca = { codigo: string; label: string; descripcion: string };
type Fila = {
  codigoMarcacion: string;
  nombre: string;
  puesto: string;
  grupo: string | null;
  tipoJornada: string | null;
  orden: number | null;
  asignaciones: string[];
  totalHoras: number;
  observaciones: string | null;
  permisos: { dia: number | null; horas: number | null; parcial: boolean }[];
};
type Plan = {
  periodo: string;
  numeroHoras: string | null;
  metaHorasAdmin: number | null;
  metaHorasOperativas: number | null;
  actualizadoEn: string | null;
  actualizadoPorNombre: string | null;
  filas: Fila[];
};
type Tramite = {
  id: string;
  categoria: string;
  categoriaLabel: string;
  empleadoNombre: string;
  estado: string;
  estadoLabel: string;
  fechaInicio: string | null;
  fechaFin: string | null;
  horas: number | null;
  tipoSolicitud: string | null;
  creadoEn: string | null;
  revisadoPorNombre: string | null;
};
type Datos = {
  mes: string;
  diasMes: number;
  area: { id: string; nombre: string };
  areas: { id: string; nombre: string; corto: string }[];
  plan: Plan | null;
  horarios: Horario[];
  marcas: Marca[];
  vacaciones: { nombre: string; codigoMarcacion: string; quincena: number | null }[];
  tramites: Tramite[];
  marcacion: {
    totalGeneral: number | null;
    cargadoEn: string | null;
    publicado: boolean;
    empleados: { codigoMarcacion: string; nombre: string; total: number | null; dias: number; minutos: number }[];
  } | null;
};

type Pestana = "plan" | "tramites" | "vacaciones" | "marcacion";
type CambioCelda = { codigoMarcacion: string; nombre: string; dia: number; antes: string; despues: string };
const claveFila = (f: { codigoMarcacion: string; nombre: string }) => f.codigoMarcacion || `n:${f.nombre}`;

async function guardarPlan(
  mes: string,
  area: string,
  cambios: CambioCelda[],
): Promise<{ ok: boolean; error?: string; choques?: { nombre: string; dia: number | null; ahora: string }[] }> {
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) return { ok: false, error: "Sesión vencida. Vuelva a entrar." };
  const r = await fetch("/api/services/administrativo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, accion: "guardarPlan", mes, area, cambios }),
  });
  const j = (await r.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    choques?: { nombre: string; dia: number | null; ahora: string }[];
  };
  return { ok: Boolean(j.ok), error: j.error, choques: j.choques };
}

const GRUPOS = [
  "Administrativo",
  "Consulta Externa",
  "Grupo 1",
  "Grupo 2",
  "Grupo 3",
  "Grupo 4",
  "Equipo de emergencia",
  "Equipo de apoyo diurno / emergencia",
];
const GRUPOS_EMERGENCIA = new Set(["Equipo de emergencia", "Equipo de apoyo diurno / emergencia"]);
const DIAS_SEMANA = ["D", "L", "M", "M", "J", "V", "S"];

function mesActualSV(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/El_Salvador" }).slice(0, 7);
}
function fechaCorta(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-SV", { timeZone: "America/El_Salvador", day: "2-digit", month: "short" });
}
function fechaHora(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("es-SV", {
    timeZone: "America/El_Salvador",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
function nombreMes(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  const t = new Date(a, m - 1, 15).toLocaleDateString("es-SV", { month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function ordenGrupo(g: string | null): number {
  const i = GRUPOS.indexOf(g ?? "");
  return i === -1 ? 99 : i;
}

async function pedir(mes: string, area: string): Promise<Datos> {
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) throw new Error("Sesión vencida. Vuelva a entrar.");
  const r = await fetch("/api/services/administrativo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, mes, area }),
  });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; datos?: Datos };
  if (!j.ok || !j.datos) throw new Error(j.error || "No se pudo leer ESDOMED services.");
  return j.datos;
}

export function ServicesAdministrativo({ isLight }: { isLight: boolean }) {
  const [mes, setMes] = useState(mesActualSV);
  const [area, setArea] = useState("esdomed");
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [pestana, setPestana] = useState<Pestana>("plan");
  const [grupo, setGrupo] = useState("");
  const [buscar, setBuscar] = useState("");
  const [estadoTram, setEstadoTram] = useState("");
  const [editando, setEditando] = useState(false);
  const [pendientes, setPendientes] = useState<Record<string, CambioCelda>>({});
  const [celdaSel, setCeldaSel] = useState<{ fila: Fila; dia: number } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");
  const nPendientes = Object.keys(pendientes).length;

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    setPendientes({});
    setCeldaSel(null);
    try {
      setDatos(await pedir(mes, area));
    } catch (e) {
      setError((e as Error).message);
      setDatos(null);
    } finally {
      setCargando(false);
    }
  }, [mes, area]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const esEsdomed = area === "esdomed";
  useEffect(() => {
    if (!esEsdomed) setPestana("plan");
  }, [esEsdomed]);

  // ── Estilos ──
  const tarjeta = isLight
    ? "relative overflow-hidden border border-slate-200 bg-white text-slate-900"
    : "relative overflow-hidden border border-white/10 bg-[#202c41] text-slate-100";
  const sub = isLight ? "text-slate-500" : "text-slate-400";
  const input = `rounded-xl px-3 py-2 text-sm outline-none transition focus:border-sky-400/60 ${
    isLight
      ? "border border-slate-200 bg-white text-slate-900"
      : "border border-white/[0.08] bg-white/[0.035] text-white [color-scheme:dark]"
  }`;
  const btnSec = `rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
    isLight
      ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      : "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]"
  }`;
  const borde = isLight ? "border-slate-200" : "border-white/10";
  const etiqueta = `text-[11px] font-semibold uppercase tracking-[0.14em] ${sub}`;

  // ── Catálogo de horarios ──
  const mapaHorarios = useMemo(() => new Map((datos?.horarios ?? []).map((h) => [h.codigo, h])), [datos]);
  const mapaMarcas = useMemo(() => new Map((datos?.marcas ?? []).map((m) => [m.codigo, m])), [datos]);
  const valorCelda = useCallback(
    (f: Fila, dia: number) => pendientes[`${claveFila(f)}|${dia}`]?.despues ?? f.asignaciones[dia - 1] ?? "",
    [pendientes],
  );

  const colorCelda = useCallback(
    (c: string): string => {
      const v = c.trim().toUpperCase();
      if (!v) return isLight ? "text-slate-300" : "text-slate-600";
      if (v === "VAC") return "bg-sky-500/15 text-sky-600 dark:text-sky-300";
      if (v === "INC" || v === "MAT" || v === "LIC") return "bg-violet-500/15 text-violet-600";
      if (v === "PER") return "bg-amber-500/20 text-amber-700";
      if (v === "ASU") return "bg-slate-500/15";
      const h = mapaHorarios.get(v);
      if (!h) return "bg-rose-500/15 text-rose-600";
      if (h.horas >= 24) return "bg-rose-500/15 text-rose-700 font-bold";
      if (h.horas >= 12) return "bg-orange-500/15 text-orange-700";
      return "";
    },
    [mapaHorarios, isLight],
  );

  const filas = useMemo(() => {
    const todas = [...(datos?.plan?.filas ?? [])].sort((a, b) => {
      const g = ordenGrupo(a.grupo) - ordenGrupo(b.grupo);
      if (g) return g;
      if (a.orden != null && b.orden != null && a.orden !== b.orden) return a.orden - b.orden;
      return a.nombre.localeCompare(b.nombre);
    });
    const q = buscar.trim().toLowerCase();
    return todas.filter(
      (f) =>
        (!grupo || (f.grupo ?? "Sin grupo") === grupo) &&
        (!q || f.nombre.toLowerCase().includes(q) || f.codigoMarcacion.toLowerCase().includes(q)),
    );
  }, [datos, grupo, buscar]);

  const gruposPresentes = useMemo(
    () => [...new Set((datos?.plan?.filas ?? []).map((f) => f.grupo ?? "Sin grupo"))].sort((a, b) => ordenGrupo(a) - ordenGrupo(b)),
    [datos],
  );

  const diasInfo = useMemo(() => {
    if (!datos) return [];
    const [a, m] = datos.mes.split("-").map(Number);
    return Array.from({ length: datos.diasMes }, (_, i) => {
      const dow = new Date(a, m - 1, i + 1).getDay();
      return { dia: i + 1, letra: DIAS_SEMANA[dow], finde: dow === 0 || dow === 6 };
    });
  }, [datos]);

  // Cobertura 24 h de emergencia: un turno de 24 h, o un turno nocturno que
  // entra a las 3 pm más alguien de día desde las 7 am (TO2 + TH94 cruzados).
  const cobertura = useMemo(() => {
    const plan = datos?.plan;
    if (!plan || !esEsdomed) return null;
    const equipo = plan.filas.filter((f) => GRUPOS_EMERGENCIA.has(f.grupo ?? ""));
    if (!equipo.length) return null;
    return diasInfo.map(({ dia }) => {
      const codigos = equipo.map((f) => mapaHorarios.get(valorCelda(f, dia).trim().toUpperCase())).filter(Boolean) as Horario[];
      const personas = codigos.length;
      const completo = codigos.some((h) => h.horas >= 24);
      const noche = codigos.some((h) => h.entrada === "3:00 pm" && h.salida === "7:00 am");
      const dia7 = codigos.some((h) => h.entrada === "7:00 am" && h.horas >= 8 && h.horas < 24);
      return { dia, personas, cubierto: completo || (noche && dia7) };
    });
  }, [datos, diasInfo, mapaHorarios, esEsdomed, valorCelda]);

  const totalHoras = useMemo(() => (datos?.plan?.filas ?? []).reduce((s, f) => s + f.totalHoras, 0), [datos]);

  const diasSinCobertura = cobertura?.filter((c) => !c.cubierto).length ?? 0;

  // ── Edición ──
  const poner = useCallback((f: Fila, dia: number, despues: string) => {
    const k = `${claveFila(f)}|${dia}`;
    const antes = (f.asignaciones[dia - 1] ?? "").trim().toUpperCase();
    const nuevo = despues.trim().toUpperCase();
    setPendientes((p) => {
      const sig = { ...p };
      if (nuevo === antes) delete sig[k];
      else sig[k] = { codigoMarcacion: f.codigoMarcacion, nombre: f.nombre, dia, antes, despues: nuevo };
      return sig;
    });
  }, []);
  const horasFila = useCallback(
    (f: Fila) => f.asignaciones.reduce((acc, _c, i) => acc + (mapaHorarios.get(valorCelda(f, i + 1).trim().toUpperCase())?.horas ?? 0), 0),
    [mapaHorarios, valorCelda],
  );
  const guardar = async () => {
    if (!nPendientes) return;
    setGuardando(true);
    setError("");
    setAviso("");
    const r = await guardarPlan(mes, area, Object.values(pendientes));
    setGuardando(false);
    if (r.ok) {
      setAviso(`Se guardaron ${nPendientes} ${nPendientes === 1 ? "cambio" : "cambios"} en ESDOMED services.`);
      setEditando(false);
      await cargar();
      return;
    }
    if (r.choques?.length) {
      setError(
        `${r.error || "Otra persona cambió el plan"}. No se guardó nada. Celdas en conflicto: ` +
          r.choques.map((c) => `${c.nombre}${c.dia ? ` día ${c.dia}` : ""} (ahora: ${c.ahora})`).join("; ") +
          '. Pulse "Actualizar" para ver la versión actual (sus cambios se perderán).',
      );
      return;
    }
    setError(r.error || "No se pudo guardar.");
  };

  const tramites = useMemo(
    () => (datos?.tramites ?? []).filter((t) => !estadoTram || t.estado === estadoTram),
    [datos, estadoTram],
  );
  const conteoEstados = useMemo(() => {
    const m: Record<string, { label: string; n: number }> = {};
    (datos?.tramites ?? []).forEach((t) => {
      m[t.estado] = { label: t.estadoLabel, n: (m[t.estado]?.n ?? 0) + 1 };
    });
    return m;
  }, [datos]);

  const pill = (estado: string) =>
    estado === "aprobado"
      ? "bg-emerald-500/15 text-emerald-600"
      : estado === "rechazado"
        ? "bg-rose-500/15 text-rose-600"
        : estado === "pendiente"
          ? "bg-amber-500/15 text-amber-600"
          : "bg-slate-500/15";

  const pestanas: { id: Pestana; label: string }[] = [
    { id: "plan", label: "Plan de trabajo" },
    ...(esEsdomed
      ? ([
          { id: "tramites", label: `Trámites (${datos?.tramites.length ?? 0})` },
          { id: "vacaciones", label: `Vacaciones (${datos?.vacaciones.length ?? 0})` },
          { id: "marcacion", label: "Marcación" },
        ] as { id: Pestana; label: string }[])
      : []),
  ];

  return (
    <section id="panel-services-administrativo" className="space-y-4">
      <div className={`rounded-[24px] p-5 ${tarjeta}`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={etiqueta}>ESDOMED services · solo lectura</p>
            <h2 className={`mt-1 text-xl font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
              Planes de trabajo y administrativo
            </h2>
            <p className={`mt-1 max-w-2xl text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Datos en vivo de ESDOMED services. Para hacer cambios, use ESDOMED services.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1">
              <span className={etiqueta}>Mes</span>
              <input type="month" className={input} value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={etiqueta}>Área</span>
              <select className={input} value={area} onChange={(e) => setArea(e.target.value)}>
                {(datos?.areas ?? [{ id: "esdomed", corto: "ESDOMED", nombre: "ESDOMED" }]).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.corto}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className={btnSec} onClick={() => void cargar()} disabled={cargando}>
              {cargando ? "Actualizando…" : "Actualizar"}
            </button>
          </div>
        </div>
        {error ? (
          <p className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-500">{error}</p>
        ) : null}
        {aviso && !error ? (
          <p className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500">{aviso}</p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          {pestanas.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPestana(p.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                pestana === p.id
                  ? "bg-sky-500 text-white"
                  : isLight
                    ? "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {cargando && !datos ? <p className={`text-sm ${sub}`}>Cargando datos de ESDOMED services…</p> : null}

      {datos && pestana === "plan" ? (
        datos.plan ? (
          <>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              {[
                ["Personas en el plan", datos.plan.filas.length, datos.area.nombre],
                ["Horas programadas", totalHoras.toLocaleString("es-SV"), datos.plan.numeroHoras ?? ""],
                cobertura
                  ? ["Cobertura 24 h emergencia", diasSinCobertura ? `${diasSinCobertura} días sin` : "Completa", `${datos.diasMes} días del mes`]
                  : ["Metas", `${datos.plan.metaHorasAdmin ?? "—"} / ${datos.plan.metaHorasOperativas ?? "—"}`, "Admin. / operativas"],
                ["Última edición", fechaCorta(datos.plan.actualizadoEn) || "—", datos.plan.actualizadoPorNombre ?? ""],
              ].map(([t, v, s]) => (
                <div key={String(t)} className={`rounded-[20px] p-4 ${tarjeta}`}>
                  <p className={etiqueta}>{t}</p>
                  <p className={`mt-1 text-2xl font-bold ${t === "Cobertura 24 h emergencia" && diasSinCobertura ? "text-rose-500" : ""}`}>{v}</p>
                  <p className={`truncate text-xs ${sub}`}>{s}</p>
                </div>
              ))}
            </div>

            <div className={`rounded-[24px] p-4 ${tarjeta}`}>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <p className="mr-auto font-semibold">{nombreMes(datos.mes)}</p>
                <select className={input} value={grupo} onChange={(e) => setGrupo(e.target.value)}>
                  <option value="">Todos los grupos</option>
                  {gruposPresentes.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <input className={input} placeholder="Buscar nombre o código" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
                {!editando ? (
                  <button type="button" className={btnSec} onClick={() => { setEditando(true); setAviso(""); }}>
                    Editar plan
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className={btnSec}
                      disabled={guardando}
                      onClick={() => {
                        setPendientes({});
                        setCeldaSel(null);
                        setEditando(false);
                      }}
                    >
                      {nPendientes ? "Descartar cambios" : "Salir de edición"}
                    </button>
                    <button
                      type="button"
                      disabled={!nPendientes || guardando}
                      onClick={() => void guardar()}
                      className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {guardando ? "Guardando…" : `Guardar cambios${nPendientes ? ` (${nPendientes})` : ""}`}
                    </button>
                  </>
                )}
              </div>
              {editando ? (
                <p className={`mb-3 rounded-xl px-3 py-2 text-xs ${isLight ? "bg-sky-50 text-sky-800" : "bg-sky-500/10 text-sky-200"}`}>
                  Modo edición: toque una celda para cambiar el turno. Los cambios quedan resaltados hasta que pulse «Guardar cambios».
                  Crear el mes, cambiar grupos o metas se sigue haciendo en ESDOMED services.
                </p>
              ) : null}
              {editando && celdaSel ? (
                <SelectorCelda
                  fila={celdaSel.fila}
                  dia={celdaSel.dia}
                  mes={datos.mes}
                  actual={valorCelda(celdaSel.fila, celdaSel.dia)}
                  original={celdaSel.fila.asignaciones[celdaSel.dia - 1] ?? ""}
                  horarios={datos.horarios}
                  marcas={datos.marcas}
                  isLight={isLight}
                  onElegir={(v) => {
                    poner(celdaSel.fila, celdaSel.dia, v);
                    const sig = celdaSel.dia < datos.diasMes ? celdaSel.dia + 1 : celdaSel.dia;
                    setCeldaSel({ fila: celdaSel.fila, dia: sig });
                  }}
                  onCerrar={() => setCeldaSel(null)}
                />
              ) : null}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className={sub}>
                      <th className={`sticky left-0 z-10 min-w-[180px] border-b ${borde} px-2 py-1 text-left ${isLight ? "bg-white" : "bg-[#202c41]"}`}>
                        Persona
                      </th>
                      {diasInfo.map((d) => (
                        <th key={d.dia} className={`border-b ${borde} px-0.5 py-1 text-center font-semibold ${d.finde ? "text-sky-500" : ""}`}>
                          <div>{d.letra}</div>
                          <div>{d.dia}</div>
                        </th>
                      ))}
                      <th className={`border-b ${borde} px-2 py-1 text-right`}>Horas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((f, i) => {
                      const nuevoGrupo = i === 0 || (filas[i - 1].grupo ?? "") !== (f.grupo ?? "");
                      return (
                        <FilaPlan
                          key={`${f.codigoMarcacion}-${i}`}
                          f={f}
                          nuevoGrupo={nuevoGrupo}
                          columnas={diasInfo.length + 2}
                          borde={borde}
                          sub={sub}
                          isLight={isLight}
                          colorCelda={colorCelda}
                          valor={(dia) => valorCelda(f, dia)}
                          cambiada={(dia) => Boolean(pendientes[`${claveFila(f)}|${dia}`])}
                          horas={horasFila(f)}
                          seleccionado={celdaSel && claveFila(celdaSel.fila) === claveFila(f) ? celdaSel.dia : null}
                          onCelda={editando ? (dia) => setCeldaSel({ fila: f, dia }) : undefined}
                          titulo={(c) => {
                            const v = c.trim().toUpperCase();
                            const h = mapaHorarios.get(v);
                            if (h) return `${v}: ${h.entrada} – ${h.salida} (${h.horas} h)`;
                            return mapaMarcas.get(v)?.label ?? (v ? v : "Descanso");
                          }}
                        />
                      );
                    })}
                    {cobertura ? (
                      <tr className="font-semibold">
                        <td className={`sticky left-0 z-10 border-t-2 ${borde} px-2 py-1 ${isLight ? "bg-white" : "bg-[#202c41]"}`}>
                          Emergencia 24 h
                        </td>
                        {cobertura.map((c) => (
                          <td
                            key={c.dia}
                            title={c.cubierto ? "Cubierto las 24 h" : "Sin cobertura completa de 24 h"}
                            className={`border-t-2 ${borde} px-0.5 py-1 text-center ${c.cubierto ? "text-emerald-500" : "bg-rose-500/15 text-rose-600"}`}
                          >
                            {c.cubierto ? "✓" : "✗"}
                          </td>
                        ))}
                        <td className={`border-t-2 ${borde}`} />
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <p className={`mt-3 text-xs ${sub}`}>
                Pase el cursor sobre un código para ver su horario. Rojo intenso: turno de 24 h · naranja: 12 a 16 h · azul: vacaciones ·
                ámbar: permiso · violeta: incapacidad o licencia.
              </p>
            </div>
          </>
        ) : (
          <div className={`rounded-[24px] p-5 text-sm ${tarjeta}`}>
            {datos.area.nombre} todavía no tiene plan de trabajo para {nombreMes(datos.mes).toLowerCase()}.
          </div>
        )
      ) : null}

      {datos && pestana === "tramites" ? (
        <div className={`rounded-[24px] p-4 ${tarjeta}`}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <p className="mr-auto font-semibold">Trámites de personal · {nombreMes(datos.mes)}</p>
            <select className={input} value={estadoTram} onChange={(e) => setEstadoTram(e.target.value)}>
              <option value="">Todos ({datos.tramites.length})</option>
              {Object.entries(conteoEstados).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label} ({v.n})
                </option>
              ))}
            </select>
          </div>
          {tramites.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className={`text-left text-xs ${sub}`}>
                    <th className={`border-b ${borde} px-2 py-2`}>Persona</th>
                    <th className={`border-b ${borde} px-2 py-2`}>Trámite</th>
                    <th className={`border-b ${borde} px-2 py-2`}>Fechas</th>
                    <th className={`border-b ${borde} px-2 py-2`}>Horas</th>
                    <th className={`border-b ${borde} px-2 py-2`}>Estado</th>
                    <th className={`border-b ${borde} px-2 py-2`}>Presentado</th>
                  </tr>
                </thead>
                <tbody>
                  {tramites.map((t) => (
                    <tr key={t.id}>
                      <td className={`border-b ${borde} px-2 py-2 font-medium`}>{t.empleadoNombre}</td>
                      <td className={`border-b ${borde} px-2 py-2`}>
                        {t.categoriaLabel}
                        {t.tipoSolicitud === "diferido" ? <span className={`ml-1 text-xs ${sub}`}>(diferido)</span> : null}
                      </td>
                      <td className={`border-b ${borde} px-2 py-2 whitespace-nowrap`}>
                        {t.fechaInicio ? `${fechaCorta(t.fechaInicio)}${t.fechaFin && fechaCorta(t.fechaFin) !== fechaCorta(t.fechaInicio) ? ` – ${fechaCorta(t.fechaFin)}` : ""}` : "—"}
                      </td>
                      <td className={`border-b ${borde} px-2 py-2`}>{t.horas ?? "—"}</td>
                      <td className={`border-b ${borde} px-2 py-2`}>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${pill(t.estado)}`}>{t.estadoLabel}</span>
                        {t.revisadoPorNombre ? <div className={`mt-0.5 text-[11px] ${sub}`}>por {t.revisadoPorNombre}</div> : null}
                      </td>
                      <td className={`border-b ${borde} px-2 py-2 whitespace-nowrap text-xs ${sub}`}>{fechaHora(t.creadoEn)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={`text-sm ${sub}`}>No hay trámites en este mes.</p>
          )}
        </div>
      ) : null}

      {datos && pestana === "vacaciones" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((q) => {
            const lista = datos.vacaciones.filter((v) => v.quincena === q);
            return (
              <div key={q} className={`rounded-[24px] p-4 ${tarjeta}`}>
                <p className={etiqueta}>{q === 1 ? "Del 1 al 15" : `Del 16 al ${datos.diasMes}`}</p>
                <p className="mb-3 font-semibold">
                  {q === 1 ? "Primera" : "Segunda"} quincena · {nombreMes(datos.mes)}
                </p>
                {lista.length ? (
                  <ul className="space-y-1.5 text-sm">
                    {lista.map((v) => (
                      <li key={`${v.codigoMarcacion}-${v.nombre}`} className="flex justify-between gap-2">
                        <span>{v.nombre}</span>
                        <span className={sub}>{v.codigoMarcacion}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={`text-sm ${sub}`}>Nadie programado.</p>
                )}
              </div>
            );
          })}
        </div>
      ) : null}

      {datos && pestana === "marcacion" ? (
        <div className={`rounded-[24px] p-4 ${tarjeta}`}>
          {datos.marcacion ? (
            <>
              <div className="mb-3 flex flex-wrap items-baseline gap-3">
                <p className="mr-auto font-semibold">Inconsistencias de marcación · {nombreMes(datos.mes)}</p>
                <span className={`text-xs ${sub}`}>
                  {datos.marcacion.publicado ? "Publicado al personal" : "Aún no publicado al personal"} · cargado{" "}
                  {fechaHora(datos.marcacion.cargadoEn)}
                </span>
                <span className="text-sm font-semibold">
                  Total: ${(datos.marcacion.totalGeneral ?? 0).toLocaleString("es-SV", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={`text-left text-xs ${sub}`}>
                      <th className={`border-b ${borde} px-2 py-2`}>Persona</th>
                      <th className={`border-b ${borde} px-2 py-2`}>Código</th>
                      <th className={`border-b ${borde} px-2 py-2 text-right`}>Días con incidencia</th>
                      <th className={`border-b ${borde} px-2 py-2 text-right`}>Minutos</th>
                      <th className={`border-b ${borde} px-2 py-2 text-right`}>Descuento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datos.marcacion.empleados.map((e) => (
                      <tr key={`${e.codigoMarcacion}-${e.nombre}`}>
                        <td className={`border-b ${borde} px-2 py-2 font-medium`}>{e.nombre}</td>
                        <td className={`border-b ${borde} px-2 py-2 ${sub}`}>{e.codigoMarcacion}</td>
                        <td className={`border-b ${borde} px-2 py-2 text-right`}>{e.dias}</td>
                        <td className={`border-b ${borde} px-2 py-2 text-right`}>{e.minutos}</td>
                        <td className={`border-b ${borde} px-2 py-2 text-right`}>
                          ${(e.total ?? 0).toLocaleString("es-SV", { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className={`text-sm ${sub}`}>Aún no se ha cargado el reporte de marcación de {nombreMes(datos.mes).toLowerCase()}.</p>
          )}
        </div>
      ) : null}
    </section>
  );
}

function FilaPlan({
  f,
  nuevoGrupo,
  columnas,
  borde,
  sub,
  isLight,
  colorCelda,
  titulo,
  valor,
  cambiada,
  horas,
  seleccionado,
  onCelda,
}: {
  f: Fila;
  nuevoGrupo: boolean;
  columnas: number;
  borde: string;
  sub: string;
  isLight: boolean;
  colorCelda: (c: string) => string;
  titulo: (c: string) => string;
  valor: (dia: number) => string;
  cambiada: (dia: number) => boolean;
  horas: number;
  seleccionado: number | null;
  onCelda?: (dia: number) => void;
}) {
  const fondo = isLight ? "bg-white" : "bg-[#202c41]";
  return (
    <>
      {nuevoGrupo ? (
        <tr>
          <td colSpan={columnas} className={`px-2 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[0.12em] ${sub}`}>
            {f.grupo ?? "Sin grupo"}
          </td>
        </tr>
      ) : null}
      <tr>
        <td className={`sticky left-0 z-10 border-b ${borde} px-2 py-1 ${fondo}`} title={f.observaciones ?? undefined}>
          <div className="font-medium leading-tight">{f.nombre}</div>
          <div className={`text-[10px] ${sub}`}>
            {f.codigoMarcacion}
            {f.puesto ? ` · ${f.puesto}` : ""}
          </div>
        </td>
        {f.asignaciones.map((_orig, i) => {
          const c = valor(i + 1);
          const marcada = cambiada(i + 1);
          return (
            <td
              key={i}
              title={titulo(c)}
              onClick={onCelda ? () => onCelda(i + 1) : undefined}
              className={`border-b ${borde} px-0.5 py-1 text-center ${colorCelda(c)} ${onCelda ? "cursor-pointer hover:ring-2 hover:ring-inset hover:ring-sky-400" : ""} ${
                marcada ? "outline outline-2 -outline-offset-2 outline-emerald-500" : ""
              } ${seleccionado === i + 1 ? "ring-2 ring-inset ring-sky-500" : ""}`}
            >
              {c.trim() || "·"}
            </td>
          );
        })}
        <td className={`border-b ${borde} px-2 py-1 text-right font-semibold`}>{horas}</td>
      </tr>
    </>
  );
}

function SelectorCelda({
  fila,
  dia,
  mes,
  actual,
  original,
  horarios,
  marcas,
  isLight,
  onElegir,
  onCerrar,
}: {
  fila: Fila;
  dia: number;
  mes: string;
  actual: string;
  original: string;
  horarios: Horario[];
  marcas: Marca[];
  isLight: boolean;
  onElegir: (v: string) => void;
  onCerrar: () => void;
}) {
  const [filtro, setFiltro] = useState("");
  const tipos = useMemo(() => {
    const q = filtro.trim().toUpperCase();
    const m = new Map<string, Horario[]>();
    horarios
      .filter((h) => !q || h.codigo.includes(q) || `${h.entrada} ${h.salida}`.toUpperCase().includes(q))
      .forEach((h) => m.set(h.tipo, [...(m.get(h.tipo) ?? []), h]));
    return [...m.entries()];
  }, [horarios, filtro]);
  const [a, mm] = mes.split("-").map(Number);
  const fecha = new Date(a, mm - 1, dia).toLocaleDateString("es-SV", { weekday: "long", day: "numeric", month: "long" });
  const chip = (activo: boolean) =>
    `rounded-lg px-2 py-1 text-xs font-semibold transition ${
      activo
        ? "bg-sky-600 text-white"
        : isLight
          ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
          : "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.1]"
    }`;
  const act = actual.trim().toUpperCase();
  return (
    <div className={`mb-3 rounded-2xl border p-3 ${isLight ? "border-sky-200 bg-sky-50/60" : "border-sky-400/30 bg-sky-500/[0.06]"}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm">
          <span className="font-semibold">{fila.nombre}</span> · {fecha}
          {original.trim().toUpperCase() !== act ? (
            <span className="ml-2 text-xs text-emerald-600">antes: {original.trim() || "descanso"}</span>
          ) : null}
        </p>
        <input
          autoFocus
          className={`w-40 rounded-lg px-2 py-1 text-xs outline-none ${isLight ? "border border-slate-200 bg-white" : "border border-white/10 bg-white/[0.04] text-white"}`}
          placeholder="Buscar código u hora"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") onCerrar();
            if (e.key === "Enter") {
              const exacto = horarios.find((h) => h.codigo === filtro.trim().toUpperCase()) ?? marcas.find((x) => x.codigo === filtro.trim().toUpperCase());
              if (exacto) {
                onElegir(exacto.codigo);
                setFiltro("");
              }
            }
          }}
        />
        <button type="button" className={chip(false)} onClick={onCerrar}>
          Cerrar
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={chip(act === "")} onClick={() => onElegir("")}>
          Descanso
        </button>
        {marcas.map((m) => (
          <button key={m.codigo} type="button" title={m.descripcion} className={chip(act === m.codigo)} onClick={() => onElegir(m.codigo)}>
            {m.codigo} · {m.label}
          </button>
        ))}
      </div>
      <div className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
        {tipos.map(([tipo, lista]) => (
          <div key={tipo}>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] opacity-60">{tipo}</p>
            <div className="flex flex-wrap gap-1.5">
              {lista.map((h) => (
                <button
                  key={h.codigo}
                  type="button"
                  title={`${h.entrada} – ${h.salida} (${h.horas} h)`}
                  className={chip(act === h.codigo)}
                  onClick={() => onElegir(h.codigo)}
                >
                  {h.codigo} <span className="font-normal opacity-70">{h.entrada}–{h.salida}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] opacity-70">Al elegir, pasa solo al día siguiente para seguir llenando.</p>
    </div>
  );
}
