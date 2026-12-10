"use client";

/**
 * POA > ARCHIVO DIGITAL DEL PERSONAL (solo administradores).
 *
 * Los documentos del personal de ESDOMED (diplomas, certificados, nombramientos…)
 * viven en Google Drive, administrados por un Apps Script
 * (apps-script/archivo-personal). PULSO NO los guarda en Firestore: todo pasa por
 * /api/archivo-personal, que verifica que quien llama sea admin y agrega el token
 * de API en el servidor. Archivos grandes viajan en partes de ~3 MB (límite de
 * Vercel por llamada).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { auth } from "@/lib/firebase";
import { BTN_GUARDAR } from "@/components/ui-basicos";

type Persona = {
  id: string;
  nombre: string;
  dui: string;
  cargo: string;
  area: string;
  activo: boolean;
  documentos: number;
};
type Documento = {
  id: string;
  personaId: string;
  categoria: string;
  titulo: string;
  fecha: string;
  vence: string;
  nombre: string;
  mime: string;
  tamano: number;
  notas: string;
  subidoPor: string;
  subido: string;
};
type Resumen = {
  personas: number;
  documentos: number;
  bytes: number;
  vencidos: number;
  sinDocumentos: number;
  porVencer: { id: string; titulo: string; persona: string; vence: string }[];
  porCategoria: Record<string, number>;
  porArea: Record<string, number>;
  categorias: string[];
  actualizado: string;
  cuenta?: { usado: number; limite: number } | null;
};

const PALETA = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"];
const PALETA_OSCURO = ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#008300", "#9085e9", "#e66767"];
const MAX_BYTES = 15 * 1024 * 1024;
const PARTE = 3_000_000; // caracteres base64 por llamada
const TIPOS = ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx";
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

async function api<T>(accion: string, datos: Record<string, unknown> = {}): Promise<T> {
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) throw new Error("Sesión vencida. Vuelva a entrar.");
  const r = await fetch("/api/archivo-personal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, accion, ...datos }),
  });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; datos?: T };
  if (!j.ok) {
    if (j.error) throw new Error(j.error);
    if (r.status === 413) throw new Error("La parte enviada es demasiado grande para el servidor de PULSO (413).");
    if (r.status === 504) throw new Error("Apps Script tardó más de 60 s en responder (504). Intente de nuevo; si se repite, pruebe con un archivo más liviano.");
    throw new Error(`No se pudo completar la acción (HTTP ${r.status}).`);
  }
  return j.datos as T;
}

function tamano(b: number) {
  return b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}
function fechaLarga(s: string) {
  if (!s) return "";
  const [a, m, d] = s.slice(0, 10).split("-");
  return `${Number(d)} ${MESES[Number(m) - 1]} ${a}`;
}
function hoyMas(dias: number) {
  return new Date(Date.now() + dias * 864e5).toLocaleDateString("en-CA", { timeZone: "America/El_Salvador" });
}
function leerBase64(f: File): Promise<string> {
  return new Promise((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] || "");
    r.onerror = () => mal(new Error("No se pudo leer el archivo."));
    r.readAsDataURL(f);
  });
}

export function ArchivoPersonal({ isLight }: { isLight: boolean }) {
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [personal, setPersonal] = useState<Persona[]>([]);
  const [sel, setSel] = useState("");
  const [docs, setDocs] = useState<Documento[]>([]);
  const [buscar, setBuscar] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [formPersona, setFormPersona] = useState<Partial<Persona> | null>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [ficha, setFicha] = useState({ categoria: "", titulo: "", fecha: "", vence: "", notas: "" });
  const inputArchivo = useRef<HTMLInputElement>(null);

  const categorias = resumen?.categorias ?? [];
  const paleta = isLight ? PALETA : PALETA_OSCURO;
  const colorCat = (c: string) => {
    const i = categorias.indexOf(c);
    return paleta[(i < 0 ? 7 : i) % 8];
  };

  const cargar = useCallback(async () => {
    setOcupado("cargar");
    setError("");
    try {
      const [r, p] = await Promise.all([api<Resumen>("resumen"), api<Persona[]>("personal")]);
      setResumen(r);
      setPersonal(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  }, []);

  const cargarDocs = useCallback(async (id: string) => {
    setOcupado("docs");
    try {
      setDocs(await api<Documento[]>("documentos", { personaId: id }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    if (sel) void cargarDocs(sel);
    else setDocs([]);
  }, [sel, cargarDocs]);

  const persona = personal.find((p) => p.id === sel) || null;
  const filtrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return personal.filter((p) => !q || `${p.nombre} ${p.dui} ${p.cargo} ${p.area}`.toLowerCase().includes(q));
  }, [personal, buscar]);

  const guardarPersona = async () => {
    if (!formPersona) return;
    setOcupado("persona");
    setError("");
    try {
      const r = await api<{ id: string }>(formPersona.id ? "editarPersona" : "crearPersona", { persona: formPersona });
      setFormPersona(null);
      setSel(r.id);
      setAviso("Expediente guardado.");
      await cargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  };

  const subir = async () => {
    if (!persona || !archivo) return setError("Elija un archivo.");
    if (archivo.size > MAX_BYTES) return setError("El archivo pasa de 15 MB.");
    setOcupado("subir");
    setError("");
    setAviso("");
    try {
      const b64 = await leerBase64(archivo);
      const subidaId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      const partes = Math.max(1, Math.ceil(b64.length / PARTE));
      const ids: string[] = [];
      for (let n = 0; n < partes; n++) {
        setAviso(partes > 1 ? `Enviando parte ${n + 1} de ${partes}…` : "Enviando…");
        const r = await api<{ id?: string }>("subirParte", { subidaId, n, datos: b64.slice(n * PARTE, (n + 1) * PARTE) });
        ids.push(r?.id || "");
      }
      setAviso("Guardando en Drive…");
      await api("subirFin", {
        subidaId,
        partes,
        ids,
        ficha: {
          ...ficha,
          categoria: ficha.categoria || categorias[0],
          personaId: persona.id,
          nombre: archivo.name,
          mime: archivo.type,
        },
      });
      setAviso("Documento guardado en Drive.");
      setArchivo(null);
      setFicha({ categoria: ficha.categoria, titulo: "", fecha: "", vence: "", notas: "" });
      if (inputArchivo.current) inputArchivo.current.value = "";
      await Promise.all([cargar(), cargarDocs(persona.id)]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  };

  const abrir = async (d: Documento, descargar: boolean) => {
    const tab = descargar ? null : window.open("", "_blank");
    setOcupado(d.id);
    setError("");
    try {
      const partes: string[] = [];
      let inicio = 0;
      let mime = d.mime;
      for (;;) {
        const r = await api<{ total: number; datos: string; mime: string }>("archivoParte", {
          documentoId: d.id,
          inicio,
          largo: PARTE,
        });
        partes.push(r.datos);
        mime = r.mime || mime;
        inicio += r.datos.length;
        if (!r.datos.length || inicio >= r.total) break;
      }
      const bin = atob(partes.join(""));
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([u8], { type: mime }));
      if (tab) tab.location.href = url;
      else {
        const a = document.createElement("a");
        a.href = url;
        a.download = d.nombre;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      tab?.close();
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  };

  const borrar = async (d: Documento) => {
    if (!window.confirm(`¿Eliminar «${d.titulo}»? El archivo queda 30 días en la papelera de Drive.`)) return;
    setOcupado(d.id);
    try {
      await api("borrarDocumento", { documentoId: d.id });
      setAviso("Documento eliminado.");
      await Promise.all([cargar(), cargarDocs(d.personaId)]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  };

  // --- Estilos (mismos que el resto de PULSO) ---------------------------------
  const tarjeta = isLight
    ? "relative overflow-hidden border border-slate-200 bg-white text-slate-900"
    : "relative overflow-hidden border border-white/10 bg-[#202c41] text-slate-100";
  const sub = isLight ? "text-slate-500" : "text-slate-400";
  const input = `w-full rounded-xl px-3 py-2 text-sm outline-none transition focus:border-sky-400/60 ${
    isLight
      ? "border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
      : "border border-white/[0.08] bg-white/[0.035] text-white placeholder:text-slate-500"
  }`;
  const desplegable = `${input} ${
    isLight ? "[&_option]:bg-white [&_option]:text-slate-900" : "[&_option]:bg-[#22487f] [&_option]:text-white"
  }`;
  const etiqueta = `mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] ${sub}`;
  const btnSec = `rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
    isLight
      ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      : "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]"
  }`;
  const caja = isLight ? "border-slate-200 bg-slate-50/60" : "border-white/[0.07] bg-white/[0.02]";
  const circulos = (
    <>
      <span
        aria-hidden
        className={`pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full border-[28px] ${
          isLight ? "border-sky-600/[0.05]" : "border-white/[0.045]"
        }`}
      />
      <span
        aria-hidden
        className={`pointer-events-none absolute -bottom-24 -left-16 h-44 w-44 rounded-full ${
          isLight ? "bg-sky-600/[0.04]" : "bg-white/[0.035]"
        }`}
      />
    </>
  );

  const hoy = hoyMas(0);
  const en60 = hoyMas(60);
  const estadoVence = (v: string) => {
    if (!v) return null;
    if (v < hoy) return <span className="text-xs font-semibold text-rose-400">● Vencido {fechaLarga(v)}</span>;
    if (v <= en60) return <span className="text-xs font-semibold text-amber-400">● Vence {fechaLarga(v)}</span>;
    return <span className="text-xs font-semibold text-emerald-400">● Vigente hasta {fechaLarga(v)}</span>;
  };

  // Dona por categoría (SVG, mismos colores que los gráficos del POA).
  const dona = (() => {
    if (!resumen) return null;
    const datos = categorias.map((c) => ({ c, v: resumen.porCategoria[c] || 0 }));
    const total = datos.reduce((s, x) => s + x.v, 0);
    let a0 = -Math.PI / 2;
    const p = (r: number, a: number) => `${(85 + r * Math.cos(a)).toFixed(2)} ${(85 + r * Math.sin(a)).toFixed(2)}`;
    return (
      <div className="flex items-center gap-4">
        <svg width="150" height="150" viewBox="0 0 170 170" className="shrink-0">
          {total === 0 ? (
            <circle cx="85" cy="85" r="65" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="26" />
          ) : null}
          {datos.map((x) => {
            if (!x.v) return null;
            const a1 = a0 + (x.v / total) * Math.PI * 2 - (x.v === total ? 0.0001 : 0);
            const g = a1 - a0 > Math.PI ? 1 : 0;
            const d = `M${p(78, a0)} A78 78 0 ${g} 1 ${p(78, a1)} L${p(52, a1)} A52 52 0 ${g} 0 ${p(52, a0)}Z`;
            a0 = a1;
            return (
              <path key={x.c} d={d} fill={colorCat(x.c)}>
                <title>{`${x.c}: ${x.v}`}</title>
              </path>
            );
          })}
          <text x="85" y="84" textAnchor="middle" fontSize="26" fontWeight="700" fill="currentColor">
            {total}
          </text>
          <text x="85" y="102" textAnchor="middle" fontSize="11" fill="currentColor" opacity=".7">
            documentos
          </text>
        </svg>
        <div className="flex-1 space-y-1.5 text-[12.5px]">
          {datos.map((x) => (
            <div key={x.c} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorCat(x.c) }} />
              <span className="truncate">{x.c}</span>
              <span className="ml-auto font-semibold">{x.v}</span>
            </div>
          ))}
        </div>
      </div>
    );
  })();

  const areas = resumen
    ? Object.entries(resumen.porArea)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
    : [];
  const maxArea = Math.max(1, ...areas.map((a) => a[1]));

  const porCat = useMemo(() => {
    const m: Record<string, Documento[]> = {};
    docs.forEach((d) => (m[d.categoria] ||= []).push(d));
    return m;
  }, [docs]);

  return (
    <section id="panel-archivo-personal" className="space-y-4">
      <div className={`rounded-[24px] p-5 ${tarjeta}`}>
        {circulos}
        <div className="relative flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${sub}`}>POA · ESDOMED</p>
            <h2 className={`mt-1 text-xl font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
              Archivo digital del personal
            </h2>
            <p className={`mt-1 max-w-2xl text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Diplomas, certificados, nombramientos y otros documentos del personal. Se guardan en Google Drive,
              no en PULSO.
            </p>
          </div>
          <button type="button" className={btnSec} onClick={() => void cargar()} disabled={!!ocupado}>
            {ocupado === "cargar" ? "Actualizando…" : "Actualizar"}
          </button>
        </div>
        {error ? (
          <p className="relative mt-4 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-500">
            {error}
          </p>
        ) : null}
        {aviso && !error ? (
          <p className="relative mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500">
            {aviso}
          </p>
        ) : null}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          ["Personal", resumen?.personas ?? "—", resumen ? `${resumen.sinDocumentos} sin documentos` : ""],
          ["Documentos", resumen?.documentos ?? "—", resumen ? (resumen.vencidos ? `${resumen.vencidos} ${resumen.vencidos === 1 ? "vencido" : "vencidos"}` : "Ninguno vencido") : ""],
          [
            "Por vencer (60 días)",
            resumen?.porVencer.length ?? "—",
            resumen?.porVencer[0] ? `${resumen.porVencer[0].persona} · ${fechaLarga(resumen.porVencer[0].vence)}` : "Sin vencimientos próximos",
          ],
          [
            "Espacio en Drive",
            resumen ? tamano(resumen.bytes) : "—",
            resumen?.cuenta?.limite
              ? `Cuenta Google: ${(resumen.cuenta.usado / 1073741824).toFixed(2)} de ${(resumen.cuenta.limite / 1073741824).toFixed(0)} GB`
              : "Fuera de PULSO",
          ],
        ].map(([t, v, s]) => (
          <div key={String(t)} className={`rounded-[20px] p-4 ${tarjeta}`}>
            {circulos}
            <p className={`relative text-[11px] font-semibold uppercase tracking-[0.14em] ${sub}`}>{t}</p>
            <p className="relative mt-1 text-3xl font-bold">{v}</p>
            <p className={`relative truncate text-xs ${sub}`}>{s}</p>
          </div>
        ))}
      </div>

      {/* Gráficas */}
      <div className="grid gap-4 xl:grid-cols-2">
        <div className={`rounded-[24px] p-5 ${tarjeta}`}>
          {circulos}
          <div className="relative">
            <p className={etiqueta}>Distribución</p>
            <p className="mb-3 font-semibold">Documentos por categoría</p>
            {dona}
          </div>
        </div>
        <div className={`rounded-[24px] p-5 ${tarjeta}`}>
          {circulos}
          <div className="relative">
            <p className={etiqueta}>Por área</p>
            <p className="mb-3 font-semibold">Documentos por área</p>
            {areas.length ? (
              <div className="space-y-2.5">
                {areas.map(([a, v]) => (
                  <div key={a}>
                    <div className="mb-1 flex justify-between text-[12.5px]">
                      <span>{a}</span>
                      <b>{v}</b>
                    </div>
                    <div className={`h-2.5 overflow-hidden rounded-full ${isLight ? "bg-slate-200" : "bg-white/[0.07]"}`}>
                      <div className="h-full rounded-full" style={{ width: `${(v / maxArea) * 100}%`, background: paleta[0] }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={`py-6 text-center text-sm ${sub}`}>Sin datos todavía.</p>
            )}
          </div>
        </div>
      </div>

      {/* Personal + expediente */}
      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        <div className={`rounded-[24px] p-5 ${tarjeta}`}>
          {circulos}
          <div className="relative">
            <div className="flex items-center justify-between">
              <p className="font-semibold">Expedientes</p>
              <button
                type="button"
                className={`${BTN_GUARDAR} rounded-lg px-3 py-1 text-xs`}
                onClick={() => setFormPersona({ nombre: "", dui: "", cargo: "", area: "ESDOMED" })}
              >
                + Persona
              </button>
            </div>
            <input
              className={`${input} mt-3`}
              placeholder="Buscar por nombre, DUI o cargo"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
            />
            <div className="show-scrollbar mt-3 max-h-[520px] space-y-1.5 overflow-auto pr-1">
              {filtrados.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => {
                    setSel(p.id);
                    setFormPersona(null);
                    setAviso("");
                  }}
                  className={`block w-full rounded-xl border px-3 py-2 text-left transition ${
                    sel === p.id
                      ? isLight
                        ? "border-sky-400 bg-sky-50"
                        : "border-sky-400/50 bg-sky-400/[0.14]"
                      : isLight
                        ? "border-transparent bg-slate-50 hover:bg-slate-100"
                        : "border-transparent bg-white/[0.03] hover:bg-white/[0.07]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="flex-1 truncate text-sm font-semibold">{p.nombre}</span>
                    <span className={`rounded-full px-2 text-xs font-semibold ${isLight ? "bg-sky-100" : "bg-[#2A599A]"}`}>
                      {p.documentos}
                    </span>
                  </span>
                  <span className={`block truncate text-xs ${sub}`}>
                    {[p.cargo, p.area].filter(Boolean).join(" · ") || "Sin cargo"}
                    {p.activo ? "" : " · inactivo"}
                  </span>
                </button>
              ))}
              {!filtrados.length ? (
                <p className={`py-6 text-center text-sm ${sub}`}>
                  {ocupado === "cargar" ? "Cargando…" : personal.length ? "Sin resultados" : "Agregue a la primera persona."}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className={`rounded-[24px] p-5 ${tarjeta}`}>
          {circulos}
          <div className="relative">
            {formPersona ? (
              <div>
                <p className={etiqueta}>{formPersona.id ? "Editar datos" : "Nuevo expediente"}</p>
                <div className="mt-2 grid gap-3 md:grid-cols-3">
                  <label className="block md:col-span-3">
                    <span className={etiqueta}>Nombre completo</span>
                    <input
                      className={input}
                      value={formPersona.nombre ?? ""}
                      onChange={(e) => setFormPersona({ ...formPersona, nombre: e.target.value })}
                    />
                  </label>
                  {(
                    [
                      ["dui", "DUI", "00000000-0"],
                      ["cargo", "Cargo", "Ej.: Técnico de archivo"],
                      ["area", "Área", "Ej.: Emergencia"],
                    ] as const
                  ).map(([k, t, ph]) => (
                    <label key={k} className="block">
                      <span className={etiqueta}>{t}</span>
                      <input
                        className={input}
                        placeholder={ph}
                        value={String(formPersona[k] ?? "")}
                        onChange={(e) => setFormPersona({ ...formPersona, [k]: e.target.value })}
                      />
                    </label>
                  ))}
                  {formPersona.id ? (
                    <label className="block">
                      <span className={etiqueta}>Estado</span>
                      <select
                        className={desplegable}
                        value={formPersona.activo === false ? "0" : "1"}
                        onChange={(e) => setFormPersona({ ...formPersona, activo: e.target.value === "1" })}
                      >
                        <option value="1">Activo</option>
                        <option value="0">Inactivo</option>
                      </select>
                    </label>
                  ) : null}
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <button type="button" className={btnSec} onClick={() => setFormPersona(null)}>
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={!!ocupado}
                    onClick={() => void guardarPersona()}
                    className={`${BTN_GUARDAR} rounded-xl px-4 py-2 text-sm disabled:opacity-50`}
                  >
                    {ocupado === "persona" ? "Guardando…" : "Guardar"}
                  </button>
                </div>
              </div>
            ) : !persona ? (
              <p className={`py-16 text-center text-sm ${sub}`}>Elija una persona para ver sus documentos.</p>
            ) : (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className={etiqueta}>Expediente</p>
                    <p className="text-lg font-semibold">{persona.nombre}</p>
                    <p className={`text-sm ${sub}`}>
                      {[persona.dui ? `DUI ${persona.dui}` : "", persona.cargo, persona.area].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <button type="button" className={btnSec} onClick={() => setFormPersona({ ...persona })}>
                    Editar datos
                  </button>
                </div>

                <div className={`mt-4 rounded-2xl border p-4 ${caja}`}>
                  <p className="text-sm font-semibold">Adjuntar documento</p>
                  <div className="mt-3 grid gap-3 md:grid-cols-3">
                    <label className="block md:col-span-3">
                      <span className={etiqueta}>Archivo (PDF, imagen o Word, máx. 15 MB)</span>
                      <input
                        ref={inputArchivo}
                        type="file"
                        accept={TIPOS}
                        className={`${input} file:mr-3 file:rounded-lg file:border-0 file:bg-[#1f6f68] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white`}
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          setArchivo(f);
                          if (f && !ficha.titulo.trim()) setFicha({ ...ficha, titulo: f.name.replace(/\.[^.]+$/, "") });
                        }}
                      />
                    </label>
                    <label className="block">
                      <span className={etiqueta}>Categoría</span>
                      <select
                        className={desplegable}
                        value={ficha.categoria || categorias[0] || ""}
                        onChange={(e) => setFicha({ ...ficha, categoria: e.target.value })}
                      >
                        {categorias.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block md:col-span-2">
                      <span className={etiqueta}>Título</span>
                      <input
                        className={input}
                        placeholder="Ej.: Licenciatura en Estadística"
                        value={ficha.titulo}
                        onChange={(e) => setFicha({ ...ficha, titulo: e.target.value })}
                      />
                    </label>
                    <label className="block">
                      <span className={etiqueta}>Fecha del documento</span>
                      <input type="date" className={input} value={ficha.fecha} onChange={(e) => setFicha({ ...ficha, fecha: e.target.value })} />
                    </label>
                    <label className="block">
                      <span className={etiqueta}>Vence (opcional)</span>
                      <input type="date" className={input} value={ficha.vence} onChange={(e) => setFicha({ ...ficha, vence: e.target.value })} />
                    </label>
                    <label className="block">
                      <span className={etiqueta}>Notas (opcional)</span>
                      <input
                        className={input}
                        placeholder="Institución, n.º de registro…"
                        value={ficha.notas}
                        onChange={(e) => setFicha({ ...ficha, notas: e.target.value })}
                      />
                    </label>
                  </div>
                  {error ? (
                    <p className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-500">
                      {error}
                    </p>
                  ) : aviso ? (
                    <p className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500">
                      {aviso}
                    </p>
                  ) : null}
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => void subir()}
                      disabled={!!ocupado}
                      className={`${BTN_GUARDAR} rounded-xl px-4 py-2 text-sm transition disabled:opacity-50`}
                    >
                      {ocupado === "subir" ? "Guardando en Drive…" : "Guardar documento"}
                    </button>
                  </div>
                </div>

                {ocupado === "docs" ? <p className={`mt-4 text-sm ${sub}`}>Cargando documentos…</p> : null}
                {!docs.length && ocupado !== "docs" ? (
                  <p className={`py-8 text-center text-sm ${sub}`}>Todavía no hay documentos en este expediente.</p>
                ) : null}
                {categorias
                  .filter((c) => porCat[c])
                  .map((c) => (
                    <div key={c} className="mt-4">
                      <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorCat(c) }} />
                        {c} <span className={sub}>({porCat[c].length})</span>
                      </p>
                      <div className="space-y-1.5">
                        {porCat[c].map((d) => (
                          <div
                            key={d.id}
                            className={`flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 ${caja}`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{d.titulo}</p>
                              <p className={`truncate text-xs ${sub}`}>
                                {[d.fecha ? fechaLarga(d.fecha) : "", d.nombre, tamano(Number(d.tamano) || 0), d.notas]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                              {estadoVence(d.vence)}
                            </div>
                            <button type="button" className={btnSec} disabled={!!ocupado} onClick={() => void abrir(d, false)}>
                              {ocupado === d.id ? "…" : "Ver"}
                            </button>
                            <button type="button" className={btnSec} disabled={!!ocupado} onClick={() => void abrir(d, true)}>
                              Descargar
                            </button>
                            <button
                              type="button"
                              className={`${btnSec} ${isLight ? "text-rose-600" : "text-rose-300"}`}
                              disabled={!!ocupado}
                              onClick={() => void borrar(d)}
                            >
                              Eliminar
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
