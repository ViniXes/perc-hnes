"use client";

// Verificación en dos pasos (cliente): pantalla del código al iniciar sesión,
// ventana para activarla/desactivarla y la llamada de admin para quitarla.
// La lógica y la clave secreta están en el servidor: /api/dos-pasos.
import { useEffect, useState } from "react";
import { signInWithCustomToken, type User } from "firebase/auth";
import QRCode from "qrcode";
import { auth } from "@/lib/firebase";

type Respuesta = {
  ok: boolean;
  error?: string;
  activo?: boolean;
  sesionVerificada?: boolean;
  token?: string;
  secreto?: string;
  url?: string;
  recordar?: string;
};

// Admins: token de "equipo recordado" (30 días) guardado en este navegador.
const claveEquipo = (uid: string) => `pulso.dosPasos.equipo.${uid}`;
function guardarEquipo(t?: string) {
  const uid = auth.currentUser?.uid;
  if (!t || !uid) return;
  try {
    localStorage.setItem(claveEquipo(uid), t);
  } catch {
    // Sin almacenamiento: se pedirá el código la próxima vez.
  }
}
function leerEquipo(uid: string) {
  try {
    return localStorage.getItem(claveEquipo(uid)) || "";
  } catch {
    return "";
  }
}

async function llamar(accion: string, extra: Record<string, unknown> = {}): Promise<Respuesta> {
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) return { ok: false, error: "Su sesión expiró. Vuelva a entrar." };
  try {
    const res = await fetch("/api/dos-pasos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, accion, ...extra }),
    });
    return (await res.json()) as Respuesta;
  } catch {
    return { ok: false, error: "Sin conexión con el servidor. Intente de nuevo." };
  }
}

/** Entra de nuevo con el token verificado (mismo usuario, sesión con mfa: true). */
async function marcarSesionVerificada(token: string) {
  await signInWithCustomToken(auth, token);
}

/** Admin/supervisor: quita la verificación a otra cuenta (celular perdido). */
export async function quitarDosPasos(targetUid: string): Promise<Respuesta> {
  return llamar("quitar", { targetUid });
}

/**
 * ¿Esta sesión debe pasar el código? Si la sesión ya trae mfa: true no consulta
 * al servidor. Si el servidor no responde, no bloquea (por ahora es opcional).
 */
export function useDosPasosPendiente(user: User | null) {
  const [pendiente, setPendiente] = useState(false);
  // La cuenta aún no la activó (desde el 30/11/2026 es obligatoria para todas).
  const [sinActivar, setSinActivar] = useState(false);

  useEffect(() => {
    let vivo = true;
    // Sin sesión no se muestra nada (las pantallas exigen user), no hace falta limpiar.
    if (!user) return;
    void (async () => {
      try {
        const r = await user.getIdTokenResult();
        if (r.claims.mfa === true) {
          if (vivo) {
            setPendiente(false);
            setSinActivar(false);
          }
          return;
        }
        const estado = await llamar("estado");
        if (estado.ok && estado.activo && !estado.sesionVerificada) {
          const equipo = leerEquipo(user.uid);
          if (equipo) {
            const rec = await llamar("recordado", { dispositivo: equipo });
            if (rec.ok && rec.token) {
              const entro = await marcarSesionVerificada(rec.token).then(() => true, () => false);
              if (entro) return; // la sesión nueva (mfa: true) vuelve a pasar por aquí
            }
          }
        }
        if (vivo) {
          setPendiente(!!(estado.ok && estado.activo && !estado.sesionVerificada));
          setSinActivar(!!(estado.ok && !estado.activo));
        }
      } catch {
        if (vivo) {
          setPendiente(false);
          setSinActivar(false);
        }
      }
    })();
    return () => {
      vivo = false;
    };
  }, [user]);

  return { pendiente, setPendiente, sinActivar, setSinActivar };
}

function CampoCodigo({
  valor,
  onChange,
  autoFocus,
}: {
  valor: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <input
      value={valor}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      inputMode="numeric"
      autoComplete="one-time-code"
      autoFocus={autoFocus}
      placeholder="000000"
      aria-label="Código de 6 dígitos"
      className="mt-1.5 w-full rounded-2xl border border-white/10 bg-[#1b2537] px-3 py-3 text-center font-mono text-2xl tracking-[0.5em] text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400"
    />
  );
}

const BTN =
  "w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

/** Pantalla que no se puede cerrar: pide el código después de la contraseña. */
export function DosPasosCodigoGate({
  onVerificado,
  onSalir,
}: {
  onVerificado: () => void;
  onSalir: () => void;
}) {
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function verificar(e?: React.FormEvent) {
    e?.preventDefault();
    if (codigo.length !== 6) {
      setError("Escriba los 6 dígitos.");
      return;
    }
    setEnviando(true);
    setError("");
    const r = await llamar("verificar", { codigo });
    if (r.ok && r.token) {
      guardarEquipo(r.recordar);
      try {
        await marcarSesionVerificada(r.token);
        onVerificado();
      } catch {
        setError("No se pudo completar la verificación. Intente de nuevo.");
      }
    } else {
      setError(r.error || "No se pudo verificar el código.");
      setCodigo("");
    }
    setEnviando(false);
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="dos-pasos-gate-title" className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto p-4">
      <div className="modal-fade-in fixed inset-0 bg-slate-950/95 backdrop-blur-sm" />
      <div className="modal-pop-in relative my-16 w-full max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-[#0e1626] shadow-2xl shadow-black/60">
        <div className="h-1 w-full bg-gradient-to-r from-cyan-400 to-blue-600" />
        <form className="space-y-4 px-5 pb-6 pt-5 sm:px-6" onSubmit={verificar}>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/90">Verificación en dos pasos</p>
            <h3 id="dos-pasos-gate-title" className="mt-1 text-lg font-bold text-white">Escriba el código de su celular</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Abra Google Authenticator o Microsoft Authenticator y escriba el código de 6 dígitos que aparece en «PULSO HNES».
            </p>
          </div>
          <CampoCodigo valor={codigo} onChange={(v) => { setCodigo(v); setError(""); }} autoFocus />
          {error ? (
            <p className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p>
          ) : null}
          <button type="submit" disabled={enviando} className={BTN}>
            {enviando ? "Verificando…" : "Verificar y entrar"}
          </button>
          <p className="text-center text-[11px] text-slate-500">
            ¿Perdió el celular? Pida a un administrador de ESDOMED que le quite la verificación.
          </p>
          <button type="button" onClick={onSalir} className="w-full text-center text-xs font-semibold text-slate-500 transition hover:text-slate-300">
            Salir de PULSO
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * Ventana "Verificación en dos pasos" del menú: activar (QR) o desactivar.
 * Con `obligatorio` es la pantalla que no se puede cerrar para quien aún no la
 * activó: solo deja activarla o salir de PULSO.
 */
export function DosPasosModal({
  onClose,
  obligatorio = false,
  onActivada,
  onSalir,
  onDesactivada,
}: {
  onClose: () => void;
  obligatorio?: boolean;
  onActivada?: () => void;
  onSalir?: () => void;
  onDesactivada?: () => void;
}) {
  const [cargando, setCargando] = useState(true);
  const [activo, setActivo] = useState(false);
  const [qr, setQr] = useState("");
  const [secreto, setSecreto] = useState("");
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [desactivando, setDesactivando] = useState(false);

  useEffect(() => {
    let vivo = true;
    void llamar("estado").then((r) => {
      if (!vivo) return;
      if (r.ok) setActivo(!!r.activo);
      else setError(r.error || "No se pudo consultar.");
      setCargando(false);
    });
    return () => {
      vivo = false;
    };
  }, []);

  async function iniciar() {
    setOcupado(true);
    setError("");
    const r = await llamar("iniciar");
    if (r.ok && r.url && r.secreto) {
      setSecreto(r.secreto);
      try {
        setQr(await QRCode.toDataURL(r.url, { margin: 1, width: 220 }));
      } catch {
        setQr("");
      }
    } else {
      setError(r.error || "No se pudo iniciar la activación.");
    }
    setOcupado(false);
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    if (codigo.length !== 6) {
      setError("Escriba los 6 dígitos.");
      return;
    }
    setOcupado(true);
    setError("");
    const r = await llamar("confirmar", { codigo });
    if (r.ok && r.token) {
      guardarEquipo(r.recordar);
      try {
        await marcarSesionVerificada(r.token);
      } catch {
        // La verificación ya quedó activa; la sesión se verificará al volver a entrar.
      }
      setActivo(true);
      if (obligatorio) {
        onActivada?.();
        return;
      }
      setSecreto("");
      setQr("");
      setCodigo("");
      setAviso("Listo. Desde ahora, al entrar a PULSO se le pedirá el código del celular.");
    } else {
      setError(r.error || "No se pudo confirmar.");
    }
    setOcupado(false);
  }

  async function desactivar(e: React.FormEvent) {
    e.preventDefault();
    if (codigo.length !== 6) {
      setError("Escriba los 6 dígitos.");
      return;
    }
    setOcupado(true);
    setError("");
    const r = await llamar("desactivar", { codigo });
    if (r.ok) {
      setActivo(false);
      setDesactivando(false);
      if (onDesactivada) {
        onDesactivada();
        return;
      }
      setCodigo("");
      setAviso("La verificación en dos pasos quedó desactivada. Ya puede borrar «PULSO HNES» de la app del celular.");
    } else {
      setError(r.error || "No se pudo desactivar.");
    }
    setOcupado(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dos-pasos-title"
      className={`fixed inset-0 flex items-start justify-center overflow-y-auto p-4 ${obligatorio ? "z-[160]" : "z-50"}`}
      onClick={obligatorio ? undefined : onClose}
    >
      <div className={`modal-fade-in fixed inset-0 backdrop-blur-sm ${obligatorio ? "bg-slate-950/95" : "bg-slate-950/70"}`} />
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-pop-in relative my-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#0e1626] shadow-2xl shadow-black/50"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-cyan-400 to-blue-600" />
        <div className="space-y-4 px-6 pb-6 pt-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300/90">{obligatorio ? "Paso obligatorio" : "Seguridad"}</p>
              <h3 id="dos-pasos-title" className="mt-1 text-xl font-semibold text-white">Verificación en dos pasos</h3>
            </div>
            {obligatorio ? null : (
              <button type="button" onClick={onClose} aria-label="Cerrar" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10">
                ✕
              </button>
            )}
          </div>

          {cargando ? (
            <p className="text-sm text-slate-400">Consultando…</p>
          ) : activo ? (
            <>
              <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
                ✓ Está <strong>activa</strong>. Al entrar a PULSO, después de la contraseña se le pide el código de su app.
              </p>
              {aviso ? <p className="text-sm text-slate-300">{aviso}</p> : null}
              {desactivando ? (
                <form onSubmit={desactivar} className="space-y-3">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-300">Para registrar otro celular, escriba primero el código actual (del celular de siempre)</span>
                    <CampoCodigo valor={codigo} onChange={(v) => { setCodigo(v); setError(""); }} autoFocus />
                  </label>
                  {error ? <p className="text-sm text-rose-300">{error}</p> : null}
                  <button type="submit" disabled={ocupado} className="w-full rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50">
                    {ocupado ? "Un momento…" : "Continuar"}
                  </button>
                </form>
              ) : (
                <button type="button" onClick={() => { setDesactivando(true); setAviso(""); }} className="w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10">
                  Cambiar de celular
                </button>
              )}
            </>
          ) : secreto ? (
            <form onSubmit={confirmar} className="space-y-4">
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-300">
                <li>Instale <strong>Google Authenticator</strong> o <strong>Microsoft Authenticator</strong> en su celular.</li>
                <li>En la app, toque «+» y elija «Escanear código QR».</li>
                <li>Escanee este código y escriba abajo los 6 dígitos que aparecen.</li>
              </ol>
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="Código QR para la app de verificación" className="mx-auto h-[220px] w-[220px] rounded-xl bg-white p-2" />
              ) : null}
              <p className="text-center text-[11px] text-slate-400">
                ¿No puede escanear? Escriba esta clave en la app:
                <br />
                <span className="select-all font-mono text-xs text-slate-200">{secreto.replace(/(.{4})/g, "$1 ").trim()}</span>
              </p>
              <label className="block">
                <span className="text-xs font-medium text-slate-300">Código de 6 dígitos</span>
                <CampoCodigo valor={codigo} onChange={(v) => { setCodigo(v); setError(""); }} />
              </label>
              {error ? <p className="text-sm text-rose-300">{error}</p> : null}
              <button type="submit" disabled={ocupado} className={BTN}>
                {ocupado ? "Confirmando…" : "Confirmar y activar"}
              </button>
            </form>
          ) : (
            <>
              {obligatorio ? (
                <p className="rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
                  Para proteger la información del hospital, todas las cuentas de PULSO deben tener activa la verificación en dos pasos. Solo se configura una vez y toma un par de minutos.
                </p>
              ) : null}
              <p className="text-sm leading-relaxed text-slate-300">
                Agrega una segunda protección a su cuenta: además de la contraseña, PULSO le pedirá un código de 6 dígitos que genera una app en su celular y cambia cada 30 segundos. Aunque alguien conozca su contraseña, no podrá entrar sin su celular.
              </p>
              {aviso ? <p className="text-sm text-slate-300">{aviso}</p> : null}
              {error ? <p className="text-sm text-rose-300">{error}</p> : null}
              <button type="button" disabled={ocupado} onClick={() => void iniciar()} className={BTN}>
                {ocupado ? "Preparando…" : "Activar verificación en dos pasos"}
              </button>
            </>
          )}
          {obligatorio && onSalir ? (
            <button type="button" onClick={onSalir} className="w-full text-center text-xs font-semibold text-slate-500 transition hover:text-slate-300">
              Salir de PULSO
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
