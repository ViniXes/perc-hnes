import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const maxDuration = 60;

// ARCHIVO DIGITAL DEL PERSONAL (ESDOMED). Puente entre PULSO y el Apps Script
// que guarda los documentos en Google Drive. Los archivos NO pasan a Firestore.
//   ARCHIVO_PERSONAL_URL   = URL /exec de la web app de Apps Script
//   ARCHIVO_PERSONAL_TOKEN = token de API que da `configurar()` en el script
// El token solo vive en el servidor (nunca en NEXT_PUBLIC_*). Solo admins.

const ACCIONES = new Set([
  "resumen",
  "personal",
  "documentos",
  "crearPersona",
  "editarPersona",
  "subirParte",
  "subirFin",
  "borrarDocumento",
  "archivoParte",
]);

export async function POST(req: NextRequest) {
  const url = process.env.ARCHIVO_PERSONAL_URL?.trim();
  const token = process.env.ARCHIVO_PERSONAL_TOKEN?.trim();
  if (!url || !token) {
    return NextResponse.json(
      { ok: false, error: "Falta configurar el archivo digital (ARCHIVO_PERSONAL_URL y ARCHIVO_PERSONAL_TOKEN en Vercel)." },
      { status: 503 },
    );
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
    return NextResponse.json({ ok: false, error: "ARCHIVO_PERSONAL_URL no es una URL /exec de Apps Script." }, { status: 503 });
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
  const accion = typeof body.accion === "string" ? body.accion : "";
  if (!idToken) return NextResponse.json({ ok: false, error: "Falta autenticación." }, { status: 401 });
  if (!ACCIONES.has(accion)) return NextResponse.json({ ok: false, error: "Acción no permitida." }, { status: 400 });

  let email = "";
  let uid = "";
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    uid = decoded.uid;
    email = decoded.email || "";
  } catch {
    return NextResponse.json({ ok: false, error: "Sesión inválida." }, { status: 401 });
  }
  const perfil = await adminDb.collection("serviceUsers").doc(uid).get();
  const rol = perfil.exists ? (perfil.data()?.role as string) : "";
  if (rol !== "admin") {
    return NextResponse.json({ ok: false, error: "Solo administradores pueden ver el archivo digital." }, { status: 403 });
  }

  // Solo se reenvían los campos conocidos; el token se agrega aquí.
  const reenviar: Record<string, unknown> = { token, accion, usuario: email || uid };
  for (const k of ["personaId", "persona", "subidaId", "n", "datos", "partes", "ficha", "documentoId", "inicio", "largo"]) {
    if (k in body) reenviar[k] = body[k];
  }

  try {
    // Apps Script responde POST con un 302 a googleusercontent; fetch lo sigue.
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reenviar),
      redirect: "follow",
      cache: "no-store",
    });
    const texto = await r.text();
    let json: unknown;
    try {
      json = JSON.parse(texto);
    } catch {
      return NextResponse.json(
        { ok: false, error: "Apps Script no respondió JSON. Revise que la web app esté desplegada con acceso «Cualquier persona»." },
        { status: 502 },
      );
    }
    return NextResponse.json(json);
  } catch {
    return NextResponse.json({ ok: false, error: "No se pudo conectar con Apps Script." }, { status: 502 });
  }
}
