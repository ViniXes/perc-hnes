import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";
import { emparejar, type UsuarioPulso, type UsuarioServices } from "@/lib/services-accesos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// =============================================================================
// Acceso al menú «Services» para usuarios de PULSO que tienen cuenta en ESDOMED
// services (pedido del usuario, 2026-12-10).
//   accion "mio"     (cualquier sesión): ¿esta persona tiene el menú habilitado?
//   accion "listar"  (solo admin): empareja usuarios PULSO <-> services y
//                    devuelve coincidencias, sin pareja y lo ya habilitado.
//   accion "guardar" (solo admin): guarda la lista de habilitados.
// Lo habilitado vive en serviceConfig/servicesAccesos (solo Admin SDK). Lo que
// cada persona ve dentro de services lo decide services con su propia cuenta.
// =============================================================================

const DOC = ["serviceConfig", "servicesAccesos"] as const;
const SIN_ESDOMED_SERVICES = ["ffuentes", "rcenteno"];

type Habilitado = { servicesUid: string; servicesNombre: string; rol: string; nombre: string };

function aUsuarioPulso(uid: string, x: Record<string, unknown>): UsuarioPulso {
  const nombre =
    String(x.name || "").trim() || `${String(x.firstName || "").trim()} ${String(x.lastName || "").trim()}`.trim();
  return {
    uid,
    nombre: nombre || String(x.username || x.email || uid),
    username: String(x.username || ""),
    email: String(x.email || ""),
    dui: String(x.dui || ""),
    servicio: String(x.serviceName || ""),
    role: String(x.role || ""),
  };
}

export async function POST(req: NextRequest) {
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
  const accion = typeof body.accion === "string" ? body.accion : "";
  if (!idToken) return NextResponse.json({ ok: false, error: "Falta autenticación." }, { status: 401 });

  let uid = "";
  try {
    uid = (await adminAuth.verifyIdToken(idToken)).uid;
  } catch {
    return NextResponse.json({ ok: false, error: "Sesión inválida." }, { status: 401 });
  }
  const ref = adminDb.collection(DOC[0]).doc(DOC[1]);

  if (accion === "mio") {
    // Modo verificación de PULSO: el admin mira la app como otra cuenta y pide
    // el acceso de ESA cuenta (solo un admin puede preguntar por otro uid).
    let quien = uid;
    const otro = typeof body.uid === "string" ? body.uid.trim() : "";
    if (otro && otro !== uid && /^[\w-]{6,128}$/.test(otro)) {
      const yoPerfil = await adminDb.collection("serviceUsers").doc(uid).get();
      if (yoPerfil.data()?.role !== "admin") {
        return NextResponse.json({ ok: false, error: "Solo administradores." }, { status: 403 });
      }
      quien = otro;
    }
    const snap = await ref.get();
    const h = (snap.data()?.habilitados ?? {}) as Record<string, Habilitado>;
    const quienPerfil = await adminDb.collection("serviceUsers").doc(quien).get();
    const qd = quienPerfil.data() ?? {};
    const esAdmin =
      qd.role === "admin" && !SIN_ESDOMED_SERVICES.includes(String(qd.username || "").toLowerCase());
    let servicesUid = h[quien]?.servicesUid || "";
    if (!servicesUid && !esAdmin) return NextResponse.json({ ok: true, acceso: false, menu: null });

    // El menú lo arma services con la cuenta de esa persona: así PULSO muestra
    // solo lo que su rol permite (pedido del usuario, 2026-12-10).
    const base = (process.env.SERVICES_API_URL || "").trim().replace(/\/+$/, "");
    const key = (process.env.SERVICES_API_KEY || "").trim();
    let menu: { href: string; label: string; seccion: string }[] | null = null;
    if (base && key) {
      try {
        if (!servicesUid) {
          // Admin sin pareja guardada: se le busca su cuenta de services.
          const r = await fetch(`${base}/api/integraciones/usuarios`, { headers: { "x-api-key": key }, cache: "no-store" });
          const j = (await r.json().catch(() => null)) as { usuarios?: UsuarioServices[] } | null;
          if (r.ok && j?.usuarios) {
            const yoPulso = aUsuarioPulso(quien, qd);
            servicesUid = emparejar([yoPulso], j.usuarios).coincidencias[0]?.services.uid || "";
          }
        }
        if (servicesUid) {
          const r = await fetch(`${base}/api/integraciones/menu?uid=${encodeURIComponent(servicesUid)}`, {
            headers: { "x-api-key": key },
            cache: "no-store",
          });
          const j = (await r.json().catch(() => null)) as { menu?: { href: string; label: string; seccion: string }[] } | null;
          if (r.ok && Array.isArray(j?.menu)) menu = j.menu;
        }
      } catch {
        menu = null;
      }
    }
    return NextResponse.json({ ok: true, acceso: true, admin: esAdmin, rol: h[quien]?.rol ?? "", menu });
  }

  const perfil = await adminDb.collection("serviceUsers").doc(uid).get();
  if (!perfil.exists || perfil.data()?.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Solo administradores." }, { status: 403 });
  }
  const yo = String(perfil.data()?.username || "").toLowerCase();
  if (SIN_ESDOMED_SERVICES.includes(yo)) {
    return NextResponse.json({ ok: false, error: "Sin acceso a ESDOMED Services." }, { status: 403 });
  }

  if (accion === "guardar") {
    const entrada = (body.habilitados ?? {}) as Record<string, Partial<Habilitado>>;
    const limpio: Record<string, Habilitado> = {};
    for (const [k, v] of Object.entries(entrada).slice(0, 1000)) {
      if (!/^[\w-]{6,128}$/.test(k) || typeof v?.servicesUid !== "string") continue;
      limpio[k] = {
        servicesUid: v.servicesUid.slice(0, 128),
        servicesNombre: String(v.servicesNombre ?? "").slice(0, 160),
        rol: String(v.rol ?? "").slice(0, 80),
        nombre: String(v.nombre ?? "").slice(0, 160),
      };
    }
    await ref.set({ habilitados: limpio, actualizadoEn: new Date(), actualizadoPor: yo || uid });
    return NextResponse.json({ ok: true, total: Object.keys(limpio).length });
  }

  if (accion !== "listar") return NextResponse.json({ ok: false, error: "Acción no permitida." }, { status: 400 });

  const base = (process.env.SERVICES_API_URL || "").trim().replace(/\/+$/, "");
  const key = (process.env.SERVICES_API_KEY || "").trim();
  if (!base || !key) {
    return NextResponse.json({ ok: false, error: "Falta SERVICES_API_URL / SERVICES_API_KEY en Vercel." }, { status: 503 });
  }
  let services: UsuarioServices[] = [];
  try {
    const r = await fetch(`${base}/api/integraciones/usuarios`, { headers: { "x-api-key": key }, cache: "no-store" });
    const j = (await r.json().catch(() => null)) as { usuarios?: UsuarioServices[]; error?: string } | null;
    if (!r.ok || !j?.usuarios) {
      const motivo = r.status === 404 ? "ESDOMED services aún no tiene la API de usuarios desplegada" : j?.error || `HTTP ${r.status}`;
      return NextResponse.json({ ok: false, error: motivo }, { status: 502 });
    }
    services = j.usuarios;
  } catch {
    return NextResponse.json({ ok: false, error: "No se pudo conectar con ESDOMED services." }, { status: 502 });
  }

  const pulsoSnap = await adminDb.collection("serviceUsers").get();
  const pulso: UsuarioPulso[] = pulsoSnap.docs
    .filter((d) => d.data().isActive !== false)
    .map((d) => aUsuarioPulso(d.id, d.data()))
    .filter((u) => !SIN_ESDOMED_SERVICES.includes(u.username.toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const r = emparejar(pulso, services);
  const snap = await ref.get();
  return NextResponse.json({
    ok: true,
    coincidencias: r.coincidencias,
    pulsoSinPareja: r.sinPareja.map((u) => ({ uid: u.uid, nombre: u.nombre, username: u.username, servicio: u.servicio, role: u.role })),
    servicesSinPareja: r.servicesSinPareja.map((u) => ({ uid: u.uid, nombre: u.nombre, username: u.username, rol: u.rol })),
    habilitados: snap.data()?.habilitados ?? {},
  });
}
