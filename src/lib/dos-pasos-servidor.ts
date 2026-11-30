// Verificación en dos pasos (solo SERVIDOR). Códigos de 6 dígitos que cambian cada
// 30 s (TOTP, RFC 6238), los mismos de Google Authenticator / Microsoft Authenticator.
// Se programó aquí (no con Identity Platform) porque el proyecto de Firebase está
// en plan Spark. La clave secreta de cada cuenta vive en la colección `dosPasos`,
// que las reglas de Firestore no dejan leer a nadie: solo el Admin SDK la usa.
import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const PERIODO = 30;
const DIGITOS = 6;

export const COLECCION_DOS_PASOS = "dosPasos";
export const EMISOR = "PULSO HNES";

export function generarSecreto(): string {
  const bytes = randomBytes(20);
  let bits = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}

function base32ABytes(texto: string): Buffer {
  const limpio = texto.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const c of limpio) bits += B32.indexOf(c).toString(2).padStart(5, "0");
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

function codigoDelPaso(secreto: string, paso: number): string {
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(paso));
  const hmac = createHmac("sha1", base32ABytes(secreto)).update(contador).digest();
  const off = hmac[hmac.length - 1] & 0x0f;
  const num =
    ((hmac[off] & 0x7f) << 24) | (hmac[off + 1] << 16) | (hmac[off + 2] << 8) | hmac[off + 3];
  return String(num % 10 ** DIGITOS).padStart(DIGITOS, "0");
}

/**
 * Revisa un código. Acepta el paso actual y uno antes o después (±30 s), por si
 * el reloj del celular está un poco corrido. Devuelve el paso que coincidió, o
 * null. Pasos <= `ultimoPaso` se rechazan para que un código no sirva dos veces.
 */
export function verificarCodigo(secreto: string, codigo: string, ultimoPaso = 0): number | null {
  const limpio = String(codigo || "").replace(/\D/g, "");
  if (limpio.length !== DIGITOS) return null;
  const ahora = Math.floor(Date.now() / 1000 / PERIODO);
  for (const delta of [0, -1, 1]) {
    const paso = ahora + delta;
    if (paso <= ultimoPaso) continue;
    const esperado = Buffer.from(codigoDelPaso(secreto, paso));
    if (timingSafeEqual(esperado, Buffer.from(limpio))) return paso;
  }
  return null;
}

export function urlOtpauth(secreto: string, cuenta: string): string {
  const etiqueta = encodeURIComponent(`${EMISOR}:${cuenta}`);
  return `otpauth://totp/${etiqueta}?secret=${secreto}&issuer=${encodeURIComponent(EMISOR)}&algorithm=SHA1&digits=${DIGITOS}&period=${PERIODO}`;
}
