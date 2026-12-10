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
  for (const k of ["personaId", "persona", "subidaId", "n", "datos", "partes", "ficha", "documentoId", "inicio", "largo", "ids"]) {
    if (k in body) reenviar[k] = body[k];
  }

  try {
    const r = await llamarAppsScript(url, JSON.stringify(reenviar));
    let json: unknown;
    try {
      json = JSON.parse(r.texto);
    } catch {
      return NextResponse.json({ ok: false, error: diagnostico(r) }, { status: 502 });
    }
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: `No se pudo conectar con Apps Script (${(e as Error)?.message || "error de red"}).` },
      { status: 502 },
    );
  }
}

type Respuesta = { status: number; final: string; tipo: string; texto: string };

// Apps Script responde el POST con un 302 hacia script.googleusercontent.com,
// donde se recoge la salida con GET. Se sigue a mano (hasta 5 saltos) para no
// depender de cómo el runtime convierte POST→GET y para poder diagnosticar.
async function llamarAppsScript(url: string, cuerpo: string): Promise<Respuesta> {
  let r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: cuerpo,
    redirect: "manual",
    cache: "no-store",
  });
  let actual = url;
  for (let i = 0; i < 5 && r.status >= 300 && r.status < 400; i++) {
    const destino = r.headers.get("location");
    if (!destino) break;
    actual = new URL(destino, actual).toString();
    r = await fetch(actual, { method: "GET", redirect: "manual", cache: "no-store" });
  }
  return { status: r.status, final: actual, tipo: r.headers.get("content-type") || "", texto: await r.text() };
}

function diagnostico(r: Respuesta): string {
  const host = (() => {
    try {
      return new URL(r.final).host;
    } catch {
      return "";
    }
  })();
  const titulo = (r.texto.match(/<title>([^<]{0,120})<\/title>/i)?.[1] || "").trim();
  if (host.includes("accounts.google.com") || /sign in|iniciar sesi/i.test(titulo)) {
    return "Apps Script pide iniciar sesión: en Implementar › Gestionar implementaciones, «Quién tiene acceso» debe ser «Cualquier persona» (no «Cualquier persona con cuenta de Google») y «Ejecutar como: Yo».";
  }
  if (r.status === 404) {
    return "Apps Script respondió 404: la URL /exec no corresponde a una implementación activa. Copie de nuevo la URL de la aplicación web.";
  }
  if (/doPost|no se ha encontrado la función|function not found/i.test(r.texto)) {
    return "La implementación publicada no tiene doPost: pegue el Code.gs completo y publique una versión nueva (Gestionar implementaciones › Nueva versión).";
  }
  return `Apps Script no respondió JSON (HTTP ${r.status}${host ? `, ${host}` : ""}${titulo ? `: «${titulo}»` : ""}). Revise que la web app esté desplegada con «Ejecutar como: Yo» y acceso «Cualquier persona», y que tenga la última versión del código.`;
}
