import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";
import {
  COLECCION_DOS_PASOS,
  generarSecreto,
  urlOtpauth,
  verificarCodigo,
} from "@/lib/dos-pasos-servidor";

export const runtime = "nodejs";

// Verificación en dos pasos. Una sola ruta con `accion`:
//  - estado:     ¿la cuenta la tiene activa? ¿esta sesión ya pasó el código?
//  - iniciar:    crea una clave nueva (pendiente) y devuelve el enlace para el QR.
//  - confirmar:  primer código correcto -> queda activa y la sesión queda verificada.
//  - verificar:  código al iniciar sesión -> la sesión queda verificada.
//  - desactivar: la propia persona la quita (pide un código válido).
//  - recordado: admin con este equipo recordado (30 días) entra sin código.
//  - quitar:     un admin/supervisor la quita a otra cuenta (celular perdido).
// "Sesión verificada" = se entrega un token personalizado con { mfa: true }; el
// cliente vuelve a entrar con él (mismo uid) y ese dato viaja en su sesión.

type Body = { idToken?: string; accion?: string; codigo?: string; targetUid?: string; dispositivo?: string };

// Administradores: tras un código correcto, el equipo queda "recordado" 30 días
// (04/12/2026, decisión del usuario: entran a diario). Se guarda solo el hash del
// token del equipo; el token vive en el navegador de ese equipo.
const RECORDAR_MS = 30 * 24 * 60 * 60 * 1000;
const ADMINS_POR_CORREO = new Set(
  ["hcardoza.admin", "ffuentes", "amontes", "jcmiranda", "dalvarez", "jhernandez", "vhernandez", "rcenteno"]
    .map((n) => `${n}@perc-hnes.app`),
);
function hashEquipo(t: string) {
  return createHash("sha256").update(t).digest("hex");
}

const MAX_FALLOS = 5;

// Usuario -> fecha/hora (UTC). Reinicia la verificación activada antes de esa hora.
// 01/12/2026: Flor Fuentes no podía pasar el código (pedido del usuario).
const REINICIOS_FORZADOS: Record<string, string> = {
  ffuentes: "2026-12-01T13:57:00Z",
};
const BLOQUEO_MS = 10 * 60 * 1000;

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, { status });
}

export async function POST(req: NextRequest) {
  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();
  if (!adminAuth || !adminDb) {
    return json({ ok: false, error: "El servidor no está configurado (falta FIREBASE_SERVICE_ACCOUNT)." }, 503);
  }

  let body: Body = {};
  try {
    body = (await req.json()) as Body;
  } catch {
    body = {};
  }

  const idToken = typeof body.idToken === "string" ? body.idToken : "";
  if (!idToken) return json({ ok: false, error: "Falta autenticación." }, 401);

  let uid = "";
  let email = "";
  let sesionVerificada = false;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    uid = decoded.uid;
    email = decoded.email || "";
    sesionVerificada = decoded.mfa === true;
  } catch {
    return json({ ok: false, error: "Sesión inválida." }, 401);
  }

  const accion = String(body.accion || "");
  const ref = adminDb.collection(COLECCION_DOS_PASOS).doc(uid);
  let snap = await ref.get();
  // Reinicio forzado (cuenta trabada): si la verificación se activó ANTES de la
  // fecha indicada, se borra y la persona vuelve a ver el QR al entrar. Lo que
  // active después de esa fecha queda normal.
  const usuarioLocal = email.split("@")[0].toLowerCase();
  const reinicioHasta = REINICIOS_FORZADOS[usuarioLocal];
  // Solo una verificación ACTIVA y vieja: nunca la activación en curso (pendiente).
  if (reinicioHasta && snap.exists && snap.data()?.activo === true) {
    const activado = snap.data()?.activadoEn?.toMillis?.() ?? 0;
    if (activado < Date.parse(reinicioHasta)) {
      await ref.delete();
      const perfil = adminDb.collection("serviceUsers").doc(uid);
      if ((await perfil.get()).exists) await perfil.set({ dosPasos: false }, { merge: true });
      snap = await ref.get();
    }
  }
  const datos = snap.exists ? snap.data() || {} : {};
  const activo = datos.activo === true && typeof datos.secreto === "string";

  async function marcarEnPerfil(uidPerfil: string, valor: boolean) {
    const perfil = adminDb!.collection("serviceUsers").doc(uidPerfil);
    const p = await perfil.get();
    if (p.exists) await perfil.set({ dosPasos: valor, updatedAt: new Date() }, { merge: true });
  }

  async function esAdministrador() {
    if (ADMINS_POR_CORREO.has(email.toLowerCase())) return true;
    const p = await adminDb!.collection("serviceUsers").doc(uid).get();
    // 07/12/2026: el Jefe de División de Apoyo (no es admin) también recuerda el
    // equipo 30 días. Solo este beneficio de la 2FA, ningún otro permiso.
    return p.exists && (p.data()?.role === "admin" || p.data()?.serviceId === "jefatura-division-apoyo");
  }

  // Admin: recuerda este equipo 30 días. Devuelve el token para el navegador.
  async function recordarEquipo(): Promise<string | undefined> {
    if (!(await esAdministrador())) return undefined;
    const t = randomBytes(32).toString("base64url");
    const ahora = Date.now();
    const previos = (await ref.get()).data()?.recordados as Record<string, number> | undefined;
    const recordados: Record<string, number> = {};
    for (const [h, vence] of Object.entries(previos || {})) {
      if (typeof vence === "number" && vence > ahora) recordados[h] = vence;
    }
    recordados[hashEquipo(t)] = ahora + RECORDAR_MS;
    await ref.update({ recordados });
    return t;
  }

  async function tokenVerificado() {
    return adminAuth!.createCustomToken(uid, { mfa: true });
  }

  if (accion === "estado") {
    return json({ ok: true, activo, sesionVerificada });
  }

  if (accion === "iniciar") {
    if (activo && !sesionVerificada) {
      return json({ ok: false, error: "Primero verifique esta sesión con su código." }, 403);
    }
    const secreto = generarSecreto();
    await ref.set({ pendiente: secreto, pendienteEn: FieldValue.serverTimestamp() }, { merge: true });
    const cuenta = email.endsWith("@perc-hnes.app") ? email.split("@")[0] : email || uid;
    return json({ ok: true, secreto, url: urlOtpauth(secreto, cuenta) });
  }

  if (accion === "confirmar") {
    const pendiente = typeof datos.pendiente === "string" ? datos.pendiente : "";
    if (!pendiente) return json({ ok: false, error: "Vuelva a empezar la activación." }, 400);
    const paso = verificarCodigo(pendiente, String(body.codigo || ""));
    if (paso === null) {
      return json({ ok: false, error: "El código no coincide. Revise que sea el de PULSO y que la hora del celular esté bien." }, 400);
    }
    await ref.set({
      activo: true,
      secreto: pendiente,
      ultimoPaso: paso,
      fallos: 0,
      activadoEn: FieldValue.serverTimestamp(),
    });
    await marcarEnPerfil(uid, true);
    return json({ ok: true, token: await tokenVerificado(), recordar: await recordarEquipo() });
  }

  if (accion === "verificar" || accion === "desactivar") {
    if (!activo) {
      return accion === "verificar"
        ? json({ ok: true, token: await tokenVerificado() })
        : json({ ok: true });
    }
    const bloqueadoHasta = typeof datos.bloqueadoHasta === "number" ? datos.bloqueadoHasta : 0;
    if (bloqueadoHasta > Date.now()) {
      const min = Math.ceil((bloqueadoHasta - Date.now()) / 60000);
      return json({ ok: false, error: `Demasiados intentos. Espere ${min} minuto(s) e intente de nuevo.` }, 429);
    }
    const ultimoPaso = typeof datos.ultimoPaso === "number" ? datos.ultimoPaso : 0;
    const paso = verificarCodigo(datos.secreto as string, String(body.codigo || ""), ultimoPaso);
    if (paso === null) {
      const fallos = (typeof datos.fallos === "number" ? datos.fallos : 0) + 1;
      const bloquear = fallos >= MAX_FALLOS;
      await ref.set(
        { fallos: bloquear ? 0 : fallos, bloqueadoHasta: bloquear ? Date.now() + BLOQUEO_MS : 0 },
        { merge: true },
      );
      return json({
        ok: false,
        error: bloquear
          ? "Demasiados intentos. Espere 10 minutos e intente de nuevo."
          : "Código incorrecto. Use el código que muestra ahora la app (cambia cada 30 segundos).",
      }, 400);
    }
    if (accion === "desactivar") {
      await ref.delete();
      await marcarEnPerfil(uid, false);
      return json({ ok: true });
    }
    await ref.set({ ultimoPaso: paso, fallos: 0, bloqueadoHasta: 0 }, { merge: true });
    return json({ ok: true, token: await tokenVerificado(), recordar: await recordarEquipo() });
  }

  // Equipo recordado (solo admins): entra sin código si el token sigue vigente.
  if (accion === "recordado") {
    const t = typeof body.dispositivo === "string" ? body.dispositivo : "";
    const vence = (datos.recordados as Record<string, number> | undefined)?.[t ? hashEquipo(t) : ""];
    if (!activo || !t || typeof vence !== "number" || vence <= Date.now() || !(await esAdministrador())) {
      return json({ ok: false });
    }
    return json({ ok: true, token: await tokenVerificado() });
  }

  if (accion === "quitar") {
    const callerSnap = await adminDb.collection("serviceUsers").doc(uid).get();
    const rol = callerSnap.exists ? (callerSnap.data()?.role as string) : "";
    if (rol !== "admin" && rol !== "supervisor") {
      return json({ ok: false, error: "Solo administradores o supervisores pueden quitarla." }, 403);
    }
    const targetUid = typeof body.targetUid === "string" ? body.targetUid : "";
    if (!targetUid) return json({ ok: false, error: "Falta la cuenta." }, 400);
    if (rol !== "admin") {
      const t = await adminDb.collection("serviceUsers").doc(targetUid).get();
      if (t.exists && t.data()?.role === "admin") {
        return json({ ok: false, error: "Solo un administrador puede quitarla a otro administrador." }, 403);
      }
    }
    await adminDb.collection(COLECCION_DOS_PASOS).doc(targetUid).delete();
    await marcarEnPerfil(targetUid, false);
    return json({ ok: true });
  }

  return json({ ok: false, error: "Acción no válida." }, 400);
}
