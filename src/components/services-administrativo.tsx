"use client";

/**
 * ESDOMED SERVICES > ADMINISTRATIVO (solo administradores).
 *
 * Vista de SOLO LECTURA de lo administrativo que vive en ESDOMED services:
 * plan de trabajo del mes (ESDOMED u otras áreas), trámites de personal,
 * vacaciones programadas e inconsistencias de marcación. Los datos se piden a
 * /api/services/administrativo, que verifica que quien llama sea admin y agrega
 * la llave de integración en el servidor. Para editar, se usa ESDOMED services.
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

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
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
      const codigos = equipo.map((f) => mapaHorarios.get((f.asignaciones[dia - 1] ?? "").trim().toUpperCase())).filter(Boolean) as Horario[];
      const personas = codigos.length;
      const completo = codigos.some((h) => h.horas >= 24);
      const noche = codigos.some((h) => h.entrada === "3:00 pm" && h.salida === "7:00 am");
      const dia7 = codigos.some((h) => h.entrada === "7:00 am" && h.horas >= 8 && h.horas < 24);
      return { dia, personas, cubierto: completo || (noche && dia7) };
    });
  }, [datos, diasInfo, mapaHorarios, esEsdomed]);

  const totalHoras = useMemo(() => (datos?.plan?.filas ?? []).reduce((s, f) => s + f.totalHoras, 0), [datos]);
  const diasSinCobertura = cobertura?.filter((c) => !c.cubierto).length ?? 0;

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
              </div>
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
}: {
  f: Fila;
  nuevoGrupo: boolean;
  columnas: number;
  borde: string;
  sub: string;
  isLight: boolean;
  colorCelda: (c: string) => string;
  titulo: (c: string) => string;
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
        {f.asignaciones.map((c, i) => (
          <td key={i} title={titulo(c)} className={`border-b ${borde} px-0.5 py-1 text-center ${colorCelda(c)}`}>
            {c.trim() || "·"}
          </td>
        ))}
        <td className={`border-b ${borde} px-2 py-1 text-right font-semibold`}>{f.totalHoras}</td>
      </tr>
    </>
  );
}
