"use client";

/**
 * Services > ACCESO POR USUARIO (solo admins con el menú Services).
 *
 * Empareja las cuentas de PULSO con las de ESDOMED services (DUI, correo,
 * usuario o nombre) y deja habilitar a cada persona el menú «Services» dentro
 * de PULSO. Lo que cada quien ve adentro lo sigue decidiendo services con su
 * propia cuenta y rol (pedido del usuario, 2026-12-10).
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { auth } from "@/lib/firebase";
import { BTN_GUARDAR } from "@/components/ui-basicos";
import type { Coincidencia } from "@/lib/services-accesos";

type PulsoSin = { uid: string; nombre: string; username: string; servicio: string; role: string };
type ServicesSin = { uid: string; nombre: string; username: string; rol: string };
type Habilitado = { servicesUid: string; servicesNombre: string; rol: string; nombre: string };
type Datos = {
  coincidencias: Coincidencia[];
  pulsoSinPareja: PulsoSin[];
  servicesSinPareja: ServicesSin[];
  habilitados: Record<string, Habilitado>;
};

const sinTildes = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

async function llamar(cuerpo: Record<string, unknown>) {
  const idToken = await auth.currentUser?.getIdToken();
  const r = await fetch("/api/services/accesos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, ...cuerpo }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.error || `Error ${r.status}`);
  return j;
}

export function ServicesAccesos({ isLight, onVolver }: { isLight: boolean; onVolver?: () => void }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [marcados, setMarcados] = useState<Record<string, Habilitado>>({});
  // Parejas hechas a mano para quien no coincidió solo: uid PULSO -> uid services.
  const [manual, setManual] = useState<Record<string, string>>({});
  const [vista, setVista] = useState<"coinciden" | "pulso" | "services">("coinciden");
  const [filtro, setFiltro] = useState("");
  const [ocupado, setOcupado] = useState<"" | "cargar" | "guardar">("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const cargar = useCallback(async () => {
    setOcupado("cargar");
    setError("");
    try {
      const j = (await llamar({ accion: "listar" })) as Datos;
      setDatos(j);
      setMarcados(j.habilitados || {});
      const m: Record<string, string> = {};
      const enCoincidencias = new Set(j.coincidencias.map((c) => c.pulso.uid));
      for (const [uid, h] of Object.entries(j.habilitados || {})) if (!enCoincidencias.has(uid)) m[uid] = h.servicesUid;
      setManual(m);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar.");
    } finally {
      setOcupado("");
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const servicesPorUid = useMemo(() => {
    const m = new Map<string, { nombre: string; rol: string }>();
    for (const c of datos?.coincidencias ?? []) m.set(c.services.uid, { nombre: c.services.nombre, rol: c.services.rol });
    for (const s of datos?.servicesSinPareja ?? []) m.set(s.uid, { nombre: s.nombre, rol: s.rol });
    return m;
  }, [datos]);

  const cambiados = useMemo(() => {
    const a = JSON.stringify(Object.keys(datos?.habilitados ?? {}).sort());
    const b = JSON.stringify(Object.keys(marcados).sort());
    return a !== b || Object.entries(marcados).some(([k, v]) => datos?.habilitados?.[k]?.servicesUid !== v.servicesUid);
  }, [datos, marcados]);

  const alternar = (pulsoUid: string, nombre: string, servicesUid: string) => {
    setMarcados((prev) => {
      const n = { ...prev };
      if (n[pulsoUid]) delete n[pulsoUid];
      else {
        const s = servicesPorUid.get(servicesUid);
        n[pulsoUid] = { servicesUid, servicesNombre: s?.nombre ?? "", rol: s?.rol ?? "", nombre };
      }
      return n;
    });
  };

  const guardar = async () => {
    setOcupado("guardar");
    setError("");
    setAviso("");
    try {
      const j = await llamar({ accion: "guardar", habilitados: marcados });
      setDatos((d) => (d ? { ...d, habilitados: marcados } : d));
      setAviso(`Guardado: ${j.total} ${j.total === 1 ? "persona tiene" : "personas tienen"} el menú Services.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setOcupado("");
    }
  };

  const f = sinTildes(filtro.trim());
  const pasa = (...t: string[]) => !f || t.some((x) => sinTildes(x || "").includes(f));
  const coinciden = (datos?.coincidencias ?? []).filter((c) =>
    pasa(c.pulso.nombre, c.pulso.username, c.pulso.servicio, c.services.nombre, c.services.username, c.services.rol),
  );
  const pulsoSin = (datos?.pulsoSinPareja ?? []).filter((u) => pasa(u.nombre, u.username, u.servicio));
  const servicesSin = (datos?.servicesSinPareja ?? []).filter((u) => pasa(u.nombre, u.username, u.rol));
  const usadosManual = new Set(Object.values(manual));

  const tarjeta = isLight ? "border border-slate-200 bg-white" : "border border-white/10 bg-white/[0.03]";
  const sub = isLight ? "text-slate-500" : "text-slate-400";
  const texto = isLight ? "text-slate-900" : "text-white";
  const fila = isLight ? "border-slate-100" : "border-white/5";
  const btnSec = `rounded-xl px-3 py-2 text-sm font-semibold transition disabled:opacity-50 ${
    isLight ? "border border-slate-300 text-slate-700 hover:bg-slate-100" : "border border-white/15 text-slate-200 hover:bg-white/10"
  }`;
  const pestana = (activa: boolean) =>
    `rounded-xl px-3 py-1.5 text-sm font-semibold transition ${
      activa
        ? "bg-cyan-500/20 text-cyan-600 ring-1 ring-cyan-500/40 dark:text-cyan-300"
        : isLight
          ? "text-slate-600 hover:bg-slate-100"
          : "text-slate-300 hover:bg-white/10"
    }`;
  const pastillaMotivo = (m: Coincidencia["motivo"]) =>
    m === "Nombre parecido"
      ? "bg-amber-500/15 text-amber-600 ring-amber-500/30"
      : "bg-emerald-500/15 text-emerald-600 ring-emerald-500/30";
  const total = Object.keys(marcados).length;

  return (
    <section id="panel-svc-accesos" className="space-y-4">
      <div className={`rounded-[24px] p-5 ${tarjeta}`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${sub}`}>ESDOMED Services · Accesos</p>
            <h2 className={`mt-1 text-xl font-semibold ${texto}`}>Acceso por usuario</h2>
            <p className={`mt-1 max-w-3xl text-sm ${sub}`}>
              Personas de PULSO que también tienen cuenta en ESDOMED services. A quien marques le sale el menú
              «Services» en PULSO; adentro entra con su cuenta de services y ve solo lo que su rol le permite.
              Los administradores ya lo tienen.
            </p>
          </div>
          <div className="flex gap-2">
            {onVolver ? (
              <button type="button" className={btnSec} onClick={onVolver}>
                Volver a Services
              </button>
            ) : null}
            <button type="button" className={btnSec} onClick={() => void cargar()} disabled={!!ocupado}>
              {ocupado === "cargar" ? "Cargando…" : "Actualizar"}
            </button>
            <button
              type="button"
              className={`rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50 ${BTN_GUARDAR}`}
              onClick={() => void guardar()}
              disabled={!!ocupado || !datos || !cambiados}
            >
              {ocupado === "guardar" ? "Guardando…" : `Guardar (${total})`}
            </button>
          </div>
        </div>
        {error ? (
          <p className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-500">{error}</p>
        ) : null}
        {aviso && !error ? (
          <p className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500">
            {aviso}
          </p>
        ) : null}
        {cambiados && !aviso ? (
          <p className="mt-4 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-600">
            Hay cambios sin guardar.
          </p>
        ) : null}
      </div>

      {datos ? (
        <div className={`rounded-[24px] p-4 ${tarjeta}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              <button type="button" className={pestana(vista === "coinciden")} onClick={() => setVista("coinciden")}>
                Coinciden ({datos.coincidencias.length})
              </button>
              <button type="button" className={pestana(vista === "pulso")} onClick={() => setVista("pulso")}>
                Solo en PULSO ({datos.pulsoSinPareja.length})
              </button>
              <button type="button" className={pestana(vista === "services")} onClick={() => setVista("services")}>
                Solo en Services ({datos.servicesSinPareja.length})
              </button>
            </div>
            <input
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="Buscar nombre, usuario, rol…"
              className={`w-full rounded-xl px-3 py-2 text-sm sm:w-72 ${
                isLight ? "border border-slate-300 bg-white text-slate-900" : "border border-white/15 bg-white/5 text-white"
              }`}
            />
          </div>

          {vista === "coinciden" ? (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className={sub}>
                  Verde = dato exacto (DUI, correo, usuario o nombre completo). Ámbar = nombre parecido: revísalo.
                </span>
                <button
                  type="button"
                  className={btnSec}
                  onClick={() =>
                    setMarcados((prev) => {
                      const n = { ...prev };
                      for (const c of datos.coincidencias)
                        if (c.motivo !== "Nombre parecido" && c.pulso.role !== "admin" && !n[c.pulso.uid])
                          n[c.pulso.uid] = {
                            servicesUid: c.services.uid,
                            servicesNombre: c.services.nombre,
                            rol: c.services.rol,
                            nombre: c.pulso.nombre,
                          };
                      return n;
                    })
                  }
                >
                  Marcar todas las exactas
                </button>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead>
                    <tr className={`text-left text-[11px] uppercase tracking-wider ${sub}`}>
                      <th className="px-2 py-2">Acceso</th>
                      <th className="px-2 py-2">PULSO</th>
                      <th className="px-2 py-2">ESDOMED services</th>
                      <th className="px-2 py-2">Rol en services</th>
                      <th className="px-2 py-2">Coincide por</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coinciden.map((c) => {
                      const esAdmin = c.pulso.role === "admin";
                      return (
                        <tr key={c.pulso.uid} className={`border-t ${fila}`}>
                          <td className="px-2 py-2">
                            {esAdmin ? (
                              <span className={`text-xs ${sub}`}>Admin</span>
                            ) : (
                              <input
                                type="checkbox"
                                className="h-4 w-4 accent-cyan-600"
                                checked={!!marcados[c.pulso.uid]}
                                onChange={() => alternar(c.pulso.uid, c.pulso.nombre, c.services.uid)}
                              />
                            )}
                          </td>
                          <td className="px-2 py-2">
                            <p className={texto}>{c.pulso.nombre}</p>
                            <p className={`text-xs ${sub}`}>
                              {c.pulso.username}
                              {c.pulso.servicio ? ` · ${c.pulso.servicio}` : ""}
                            </p>
                          </td>
                          <td className="px-2 py-2">
                            <p className={texto}>{c.services.nombre}</p>
                            <p className={`text-xs ${sub}`}>{c.services.username}</p>
                          </td>
                          <td className={`px-2 py-2 ${sub}`}>{c.services.rol}</td>
                          <td className="px-2 py-2">
                            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${pastillaMotivo(c.motivo)}`}>
                              {c.motivo}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {coinciden.length === 0 ? <p className={`py-6 text-center text-sm ${sub}`}>Sin resultados.</p> : null}
              </div>
            </>
          ) : null}

          {vista === "pulso" ? (
            <>
              <p className={`mt-3 text-xs ${sub}`}>
                No se les encontró cuenta en services. Si sí tienen, elígela a mano y marca el acceso.
              </p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead>
                    <tr className={`text-left text-[11px] uppercase tracking-wider ${sub}`}>
                      <th className="px-2 py-2">Acceso</th>
                      <th className="px-2 py-2">PULSO</th>
                      <th className="px-2 py-2">Cuenta en services (a mano)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pulsoSin.map((u) => {
                      const elegido = manual[u.uid] || "";
                      return (
                        <tr key={u.uid} className={`border-t ${fila}`}>
                          <td className="px-2 py-2">
                            {u.role === "admin" ? (
                              <span className={`text-xs ${sub}`}>Admin</span>
                            ) : (
                              <input
                                type="checkbox"
                                className="h-4 w-4 accent-cyan-600"
                                disabled={!elegido}
                                checked={!!marcados[u.uid]}
                                onChange={() => alternar(u.uid, u.nombre, elegido)}
                              />
                            )}
                          </td>
                          <td className="px-2 py-2">
                            <p className={texto}>{u.nombre}</p>
                            <p className={`text-xs ${sub}`}>
                              {u.username}
                              {u.servicio ? ` · ${u.servicio}` : ""}
                            </p>
                          </td>
                          <td className="px-2 py-2">
                            {u.role === "admin" ? null : (
                              <select
                                value={elegido}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setManual((m) => ({ ...m, [u.uid]: v }));
                                  setMarcados((prev) => {
                                    const n = { ...prev };
                                    delete n[u.uid];
                                    return n;
                                  });
                                }}
                                className={`w-full max-w-sm rounded-lg px-2 py-1.5 text-sm ${
                                  isLight
                                    ? "border border-slate-300 bg-white text-slate-900"
                                    : "border border-white/15 bg-slate-900 text-white"
                                }`}
                              >
                                <option value="">— Sin cuenta en services —</option>
                                {datos.servicesSinPareja
                                  .filter((s) => s.uid === elegido || !usadosManual.has(s.uid))
                                  .map((s) => (
                                    <option key={s.uid} value={s.uid}>
                                      {s.nombre} · {s.rol}
                                    </option>
                                  ))}
                              </select>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {pulsoSin.length === 0 ? <p className={`py-6 text-center text-sm ${sub}`}>Sin resultados.</p> : null}
              </div>
            </>
          ) : null}

          {vista === "services" ? (
            <>
              <p className={`mt-3 text-xs ${sub}`}>Cuentas de services sin usuario en PULSO. Solo informativo.</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className={`text-left text-[11px] uppercase tracking-wider ${sub}`}>
                      <th className="px-2 py-2">Nombre</th>
                      <th className="px-2 py-2">Usuario</th>
                      <th className="px-2 py-2">Rol en services</th>
                    </tr>
                  </thead>
                  <tbody>
                    {servicesSin.map((u) => (
                      <tr key={u.uid} className={`border-t ${fila}`}>
                        <td className={`px-2 py-2 ${texto}`}>{u.nombre}</td>
                        <td className={`px-2 py-2 ${sub}`}>{u.username}</td>
                        <td className={`px-2 py-2 ${sub}`}>{u.rol}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {servicesSin.length === 0 ? <p className={`py-6 text-center text-sm ${sub}`}>Sin resultados.</p> : null}
              </div>
            </>
          ) : null}
        </div>
      ) : ocupado === "cargar" ? (
        <p className={`text-sm ${sub}`}>Emparejando usuarios…</p>
      ) : null}
    </section>
  );
}
