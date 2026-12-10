// Emparejamiento de usuarios PULSO <-> ESDOMED services (menú «Services»).
// Lógica pura: la usa /api/services/accesos en el servidor.

export type UsuarioServices = {
  uid: string;
  nombre: string;
  username: string;
  email: string;
  role: string;
  rol: string;
  dui: string;
};

export type UsuarioPulso = {
  uid: string;
  nombre: string;
  username: string;
  email: string;
  dui: string;
  servicio: string;
  role: string;
};

export type Coincidencia = {
  pulso: { uid: string; nombre: string; username: string; servicio: string; role: string };
  services: { uid: string; nombre: string; username: string; rol: string };
  motivo: "DUI" | "Correo" | "Usuario" | "Nombre completo" | "Nombre parecido";
};

const sinTildes = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// Palabras que no ayudan a identificar a la persona.
const RELLENO = new Set(["de", "del", "la", "las", "los", "y", "dr", "dra", "lic", "licda", "ing", "sr", "sra"]);

export function palabrasNombre(nombre: string): string[] {
  return sinTildes(nombre)
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !RELLENO.has(w));
}

const claveNombre = (n: string) => palabrasNombre(n).sort().join(" ");
const soloDigitos = (s: string) => s.replace(/\D/g, "");
const usuarioDe = (u: { username: string; email: string }) =>
  sinTildes(u.username || u.email.split("@")[0] || "").trim();

/**
 * Empareja cada usuario de PULSO con a lo más uno de services, en este orden:
 * DUI, correo, usuario de inicio de sesión, nombre completo (mismas palabras) y
 * nombre parecido (al menos 3 palabras en común y todas las del más corto).
 * Un usuario de services ya tomado no se vuelve a usar.
 */
export function emparejar(pulso: UsuarioPulso[], services: UsuarioServices[]) {
  const usados = new Set<string>();
  const coincidencias: Coincidencia[] = [];
  const sinPareja: UsuarioPulso[] = [];

  const intentar = (p: UsuarioPulso): { s: UsuarioServices; motivo: Coincidencia["motivo"] } | null => {
    const libres = services.filter((s) => !usados.has(s.uid));
    const dui = soloDigitos(p.dui);
    if (dui.length >= 9) {
      const s = libres.find((x) => soloDigitos(x.dui) === dui);
      if (s) return { s, motivo: "DUI" };
    }
    const correo = sinTildes(p.email).trim();
    if (correo && !correo.endsWith("@perc-hnes.app")) {
      const s = libres.find((x) => sinTildes(x.email).trim() === correo);
      if (s) return { s, motivo: "Correo" };
    }
    const usuario = usuarioDe(p);
    if (usuario.length >= 4) {
      const s = libres.find((x) => usuarioDe(x) === usuario);
      if (s) return { s, motivo: "Usuario" };
    }
    const clave = claveNombre(p.nombre);
    if (clave.split(" ").length >= 2) {
      const s = libres.find((x) => claveNombre(x.nombre) === clave);
      if (s) return { s, motivo: "Nombre completo" };
      const mias = new Set(palabrasNombre(p.nombre));
      const parecidos = libres.filter((x) => {
        const suyas = palabrasNombre(x.nombre);
        const comunes = suyas.filter((w) => mias.has(w)).length;
        return comunes >= 3 && comunes >= Math.min(suyas.length, mias.size);
      });
      if (parecidos.length === 1) return { s: parecidos[0], motivo: "Nombre parecido" };
    }
    return null;
  };

  for (const p of pulso) {
    const r = intentar(p);
    if (!r) {
      sinPareja.push(p);
      continue;
    }
    usados.add(r.s.uid);
    coincidencias.push({
      pulso: { uid: p.uid, nombre: p.nombre, username: p.username, servicio: p.servicio, role: p.role },
      services: { uid: r.s.uid, nombre: r.s.nombre, username: r.s.username, rol: r.s.rol },
      motivo: r.motivo,
    });
  }
  const servicesSinPareja = services.filter((s) => !usados.has(s.uid));
  return { coincidencias, sinPareja, servicesSinPareja };
}
