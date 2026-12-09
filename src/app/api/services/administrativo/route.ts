import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// =============================================================================
// ESDOMED SERVICES > ADMINISTRATIVO (solo administradores de PULSO).
// Puente de SOLO LECTURA hacia /api/integraciones/administrativo de Services:
// planes de trabajo, vacaciones programadas, trámites de personal e
// inconsistencias de marcación del mes. Usa las mismas variables que el
// consolidado (SERVICES_API_URL y SERVICES_API_KEY); la llave nunca sale del
// servidor. Verifica en el servidor que quien llama sea admin.
// =============================================================================

const MES_RE = /^\d{4}-\d{2}$/;
const AREA_RE = /^[a-z0-9-]{1,60}$/;

export async function POST(req: NextRequest) {
  const base = (process.env.SERVICES_API_URL || "").trim().replace(/\/+$/, "");
  const key = (process.env.SERVICES_API_KEY || "").trim();
  if (!base || !key) {
    return NextResponse.json(
      { ok: false, error: "Falta configurar SERVICES_API_URL y SERVICES_API_KEY en Vercel." },
      { status: 503 },
    );
  }
  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();
  if (!adminAuth || !adminDb) {
    return NextResponse.json({ ok: false, error: "Falta FIREBASE_SERVICE_ACCOUNT en el servidor." }, { status: 503 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }
  const idToken = typeof body.idToken === "string" ? body.idToken : "";
  const mes = typeof body.mes === "string" ? body.mes : "";
  const area = typeof body.area === "string" && body.area ? body.area : "esdomed";
  if (!idToken) return NextResponse.json({ ok: false, error: "Falta autenticación." }, { status: 401 });
  if (!MES_RE.test(mes) || !AREA_RE.test(area)) {
    return NextResponse.json({ ok: false, error: "Mes o área inválidos." }, { status: 400 });
  }

  let uid = "";
  let email = "";
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    uid = decoded.uid;
    email = decoded.email || "";
  } catch {
    return NextResponse.json({ ok: false, error: "Sesión inválida. Vuelva a entrar." }, { status: 401 });
  }
  const perfil = await adminDb.collection("serviceUsers").doc(uid).get();
  if (!perfil.exists || perfil.data()?.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Solo administradores." }, { status: 403 });
  }

  // Guardar celdas del plan de trabajo (solo admins, igual que la lectura).
  if (body.accion === "guardarPlan") {
    const p = perfil.data() ?? {};
    const usuario =
      [p.displayName, p.name, p.nombre, p.username, email, uid].find((v) => typeof v === "string" && v.trim()) || uid;
    const cambios = Array.isArray(body.cambios) ? body.cambios : [];
    const observaciones = Array.isArray(body.observaciones) ? body.observaciones : [];
    try {
      const r = await fetch(`${base}/api/integraciones/administrativo/plan`, {
        method: "POST",
        headers: { "x-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({ mes, area, usuario, cambios, observaciones }),
        cache: "no-store",
      });
      const j = (await r.json().catch(() => null)) as Record<string, unknown> | null;
      if (r.status === 409) {
        return NextResponse.json({ ok: false, conflicto: true, error: j?.error, choques: j?.choques ?? [] }, { status: 409 });
      }
      if (!r.ok || !j?.ok) {
        const motivo = r.status === 404 && !j?.error ? "ESDOMED services aún no tiene la API de edición desplegada" : (j?.error as string) || `HTTP ${r.status}`;
        return NextResponse.json({ ok: false, error: motivo }, { status: r.status === 404 || r.status === 400 ? r.status : 502 });
      }
      return NextResponse.json({ ok: true, actualizadoEn: j.actualizadoEn });
    } catch {
      return NextResponse.json({ ok: false, error: "No se pudo conectar con ESDOMED services." }, { status: 502 });
    }
  }

  const url = new URL(`${base}/api/integraciones/administrativo`);
  url.searchParams.set("mes", mes);
  url.searchParams.set("area", area);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const r = await fetch(url, { headers: { "x-api-key": key }, cache: "no-store", signal: ctrl.signal });
    const j = (await r.json().catch(() => null)) as Record<string, unknown> | null;
    if (!r.ok || !j) {
      const motivo =
        r.status === 401
          ? "la llave SERVICES_API_KEY no coincide con la de ESDOMED services"
          : r.status === 404
            ? "ESDOMED services aún no tiene esta API (falta desplegarla) o SERVICES_API_URL está mal"
            : r.status === 503
              ? "ESDOMED services no tiene configurada INTEGRACIONES_API_KEY"
              : (j?.error as string) || `HTTP ${r.status}`;
      return NextResponse.json({ ok: false, error: `ESDOMED services respondió con error: ${motivo}.` }, { status: 502 });
    }
    return NextResponse.json({ ok: true, datos: j }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    const abortado = (e as Error)?.name === "AbortError";
    return NextResponse.json(
      { ok: false, error: abortado ? "ESDOMED services tardó demasiado en responder." : "No se pudo conectar con ESDOMED services." },
      { status: 502 },
    );
  } finally {
    clearTimeout(t);
  }
}
