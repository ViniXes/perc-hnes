"use client";

/**
 * ORGANIGRAMA INSTITUCIONAL (menú lateral, visible para TODAS las cuentas).
 *
 * Redibuja el organigrama oficial del HNES (datos en src/lib/organigrama-hnes.ts)
 * como un mapa navegable: arrastrar para mover, rueda / pellizco para zoom,
 * minimapa, ramas que se abren y cierran, búsqueda, panel de detalle y una vista
 * "Índice" en lista. Todo el estilo vive en este archivo (clase .orgh) para no
 * depender de los remapeos de color de globals.css; el tema (claro/oscuro) llega
 * por props desde page.tsx.
 *
 * Se carga con next/dynamic solo al abrirlo (no pesa en el arranque de PULSO).
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as RPointerEvent,
  type ReactNode,
} from "react";
import {
  ACUERDO_ORGANIGRAMA,
  AREAS_ORG,
  ORGANIGRAMA_HNES,
  ORGANIGRAMA_VIGENCIA,
  type AreaOrg,
  type NodoOrgDef,
} from "@/lib/organigrama-hnes";

/* ───────────────────────────── Datos preparados ───────────────────────────── */

type Relacion = "raiz" | "hijo" | "asesora" | "lateral";

type Nodo = {
  id: string;
  nombre: string;
  sub?: string;
  tipo: string;
  corto: string;
  area: AreaOrg;
  punteada: boolean;
  modo?: "fila" | "pila";
  relacion: Relacion;
  hijos: Nodo[];
  izq: Nodo[];
  der: Nodo[];
  lateral?: Nodo;
  padre: Nodo | null;
  nivel: number;
  total: number;
  clave: string;
};

const TIPOS_PREFIJO =
  /^(Departamento|Unidad|Servicio|Sección|División|Área|Subdirección|Almacén|Laboratorio)\s+(de|del)\s+(.+)$/;
const TIPOS_SUELTOS = [
  "Unidad",
  "Subdirección",
  "Servicio",
  "Sección",
  "Área",
  "Departamento",
  "División",
  "Laboratorio",
  "Almacén",
];

function normalizar(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function tipoYCorto(
  nombre: string,
  raiz: boolean,
): { tipo: string; corto: string } {
  if (raiz) return { tipo: "Máxima autoridad", corto: nombre };
  const m = nombre.match(TIPOS_PREFIJO);
  if (m) {
    const resto = m[3];
    return {
      tipo: m[1],
      corto: resto.charAt(0).toUpperCase() + resto.slice(1),
    };
  }
  const primera = nombre.split(" ")[0];
  if (TIPOS_SUELTOS.includes(primera)) return { tipo: primera, corto: nombre };
  if (nombre.startsWith("UCI"))
    return { tipo: "Cuidados intensivos", corto: nombre };
  if (nombre.startsWith("Hospitalización"))
    return {
      tipo: "Hospitalización",
      corto: nombre.replace(/^Hospitalización\s+/, ""),
    };
  if (nombre.startsWith("Consejo"))
    return { tipo: "Órgano colegiado", corto: nombre };
  if (nombre.startsWith("Sala")) return { tipo: "Sala", corto: nombre };
  if (nombre.startsWith("Centro")) return { tipo: "Centro", corto: nombre };
  if (nombre.startsWith("Clínica")) return { tipo: "Clínica", corto: nombre };
  return { tipo: "Dependencia", corto: nombre };
}

function prepararArbol(def: NodoOrgDef) {
  let contador = 0;
  const lista: Nodo[] = [];
  const construir = (
    d: NodoOrgDef,
    padre: Nodo | null,
    nivel: number,
    areaHeredada: AreaOrg,
    relacion: Relacion,
  ): Nodo => {
    const area = d.area ?? areaHeredada;
    const { tipo, corto } = tipoYCorto(d.nombre, relacion === "raiz");
    const n: Nodo = {
      id: `org${contador++}`,
      nombre: d.nombre,
      sub: d.sub,
      tipo,
      corto,
      area,
      punteada: !!d.punteada,
      modo: d.modo,
      relacion,
      hijos: [],
      izq: [],
      der: [],
      padre,
      nivel,
      total: 0,
      clave: normalizar(`${d.nombre} ${d.sub ?? ""} ${tipo}`),
    };
    lista.push(n);
    if (d.lateral)
      n.lateral = construir(d.lateral, n, nivel + 1, area, "lateral");
    if (d.asesoras) {
      n.izq = d.asesoras.izq.map((x) =>
        construir(x, n, nivel + 1, area, "asesora"),
      );
      n.der = d.asesoras.der.map((x) =>
        construir(x, n, nivel + 1, area, "asesora"),
      );
    }
    n.hijos = (d.hijos ?? []).map((x) =>
      construir(x, n, nivel + 1, area, "hijo"),
    );
    n.total =
      [...n.izq, ...n.der, ...n.hijos].reduce((s, k) => s + 1 + k.total, 0) +
      (n.lateral ? 1 : 0);
    return n;
  };
  const raiz = construir(def, null, 0, def.area ?? "direccion", "raiz");
  const porId = new Map(lista.map((n) => [n.id, n]));
  return { raiz, lista, porId };
}

const ARBOL = prepararArbol(ORGANIGRAMA_HNES);
// La tarjeta de Dirección incluye también la Subdirección General.
const TOTAL_UNIDADES = ARBOL.lista.length + (ORGANIGRAMA_HNES.sub ? 1 : 0);

/** Dependencias que se abren/cierran con el botón de la tarjeta. */
const hijosDe = (n: Nodo) => [...n.izq, ...n.der, ...n.hijos];

function ancestros(n: Nodo): Nodo[] {
  const r: Nodo[] = [];
  let p = n.padre;
  while (p) {
    r.unshift(p);
    p = p.padre;
  }
  return r;
}

const ABIERTOS_INICIALES = (() => {
  const s = new Set<string>([ARBOL.raiz.id]);
  // Como la hoja resumen del documento oficial: subdirecciones y divisiones abiertas.
  for (const n of ARBOL.lista) {
    if (n.nivel === 1 && n.relacion === "hijo") s.add(n.id);
    if (n.nivel === 2 && n.padre?.nombre === "Subdirección Médica") s.add(n.id);
  }
  return s;
})();

/** En pantallas angostas se abre solo Dirección para que se lea sin hacer zoom. */
function abiertosIniciales() {
  if (typeof window !== "undefined" && window.innerWidth < 640)
    return new Set([ARBOL.raiz.id]);
  return new Set(ABIERTOS_INICIALES);
}

const TODOS_CON_HIJOS = ARBOL.lista
  .filter((n) => hijosDe(n).length > 0)
  .map((n) => n.id);

/* ───────────────────────────────── Layout ───────────────────────────────── */

const W = 236;
const H = 78;
const RW = 316;
const RH = 108;
const GX = 30; // separación entre hermanos en fila
const GY = 70; // separación vertical padre → hijos en fila
const PILA_RIEL = 20; // x del riel vertical (desde el borde de la tarjeta)
const PILA_X = 42; // sangría de los hijos en pila
const PILA_GAP = 14;
const ASE_GAP = 56; // tronco → columna de asesoras
const ASE_FILA = 18;
const LAT_GAP = 64;
const PLACA_W = 214;
const PLACA_H = 80;

type Punto = [number, number];
type Pos = { n: Nodo; x: number; y: number; w: number; h: number };
type Arista = { id: string; pts: Punto[]; punteada: boolean };
type Caja = {
  w: number;
  h: number;
  cx: number;
  nodos: Pos[];
  aristas: Arista[];
  /** Placa del acuerdo que oficializa el organigrama (solo junto a Dirección). */
  placa?: { x: number; y: number };
};

function mover(c: Caja, dx: number, dy: number): Caja {
  return {
    ...c,
    cx: c.cx + dx,
    nodos: c.nodos.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })),
    aristas: c.aristas.map((a) => ({
      ...a,
      pts: a.pts.map(([x, y]) => [x + dx, y + dy] as Punto),
    })),
  };
}

function espejar(c: Caja): Caja {
  return {
    ...c,
    cx: c.w - c.cx,
    nodos: c.nodos.map((p) => ({ ...p, x: c.w - p.x - p.w })),
    aristas: c.aristas.map((a) => ({
      ...a,
      pts: a.pts.map(([x, y]) => [c.w - x, y] as Punto),
    })),
  };
}

function tieneHijosVisibles(n: Nodo, abiertos: Set<string>) {
  return abiertos.has(n.id) && hijosDe(n).length > 0;
}

function disponer(n: Nodo, abiertos: Set<string>): Caja {
  const esRaiz = n.relacion === "raiz";
  const ow = esRaiz ? RW : W;
  const oh = esRaiz ? RH : H;
  const abierto = abiertos.has(n.id);
  const hijos = abierto ? n.hijos : [];
  const izq = abierto ? n.izq : [];
  const der = abierto ? n.der : [];
  const propia: Pos = { n, x: 0, y: 0, w: ow, h: oh };

  if (!hijos.length && !izq.length && !der.length && !n.lateral) {
    return { w: ow, h: oh, cx: ow / 2, nodos: [propia], aristas: [] };
  }

  const modo =
    n.modo ??
    (hijos.some((k) => tieneHijosVisibles(k, abiertos)) ? "fila" : "pila");

  if (modo === "pila" && !izq.length && !der.length && !n.lateral) {
    const nodos: Pos[] = [propia];
    const aristas: Arista[] = [];
    let y = oh + 20;
    let w = ow;
    for (const k of hijos) {
      const c = mover(disponer(k, abiertos), PILA_X, y);
      const kh = k.relacion === "raiz" ? RH : H;
      nodos.push(...c.nodos);
      aristas.push(...c.aristas);
      aristas.push({
        id: k.id,
        punteada: k.punteada,
        pts: [
          [PILA_RIEL, oh],
          [PILA_RIEL, y + kh / 2],
          [PILA_X, y + kh / 2],
        ],
      });
      w = Math.max(w, PILA_X + c.w);
      y += c.h + PILA_GAP;
    }
    return { w, h: y - PILA_GAP, cx: ow / 2, nodos, aristas };
  }

  // ── FILA (con columnas de asesoras y órgano lateral opcionales) ──
  const cajasHijos = hijos.map((k) => disponer(k, abiertos));
  const xs: number[] = [];
  let cw = 0;
  cajasHijos.forEach((c, i) => {
    if (i > 0) cw += GX;
    xs.push(cw);
    cw += c.w;
  });
  const ccx = cajasHijos.length
    ? (xs[0] +
        cajasHijos[0].cx +
        xs[xs.length - 1] +
        cajasHijos[cajasHijos.length - 1].cx) /
      2
    : 0;
  const filaH = cajasHijos.reduce((m, c) => Math.max(m, c.h), 0);

  const filasAse = Math.max(izq.length, der.length);
  const cajasIzq = izq.map((k) => espejar(disponer(k, abiertos)));
  const cajasDer = der.map((k) => disponer(k, abiertos));
  const anchoIzq = cajasIzq.reduce((m, c) => Math.max(m, c.w), 0);

  const T = Math.max(
    ow / 2,
    esRaiz ? ow / 2 + LAT_GAP + PLACA_W : 0,
    filasAse ? anchoIzq + ASE_GAP : 0,
    cajasHijos.length ? ccx : 0,
  );
  const nodos: Pos[] = [{ ...propia, x: T - ow / 2 }];
  const aristas: Arista[] = [];
  let ancho = T + ow / 2;

  if (n.lateral) {
    const lx = T + ow / 2 + LAT_GAP;
    const ly = (oh - H) / 2;
    nodos.push({ n: n.lateral, x: lx, y: ly, w: W, h: H });
    aristas.push({
      id: n.lateral.id,
      punteada: true,
      pts: [
        [T + ow / 2, oh / 2],
        [lx, oh / 2],
      ],
    });
    ancho = Math.max(ancho, lx + W);
  }

  let y = oh;
  if (filasAse) {
    y += 34;
    for (let i = 0; i < filasAse; i++) {
      const L = cajasIzq[i];
      const R = cajasDer[i];
      const alto = Math.max(L?.h ?? 0, R?.h ?? 0);
      if (L) {
        const k = izq[i];
        const c = mover(L, T - ASE_GAP - L.w, y);
        nodos.push(...c.nodos);
        aristas.push(...c.aristas);
        aristas.push({
          id: k.id,
          punteada: k.punteada,
          pts: [
            [T, oh],
            [T, y + H / 2],
            [T - ASE_GAP, y + H / 2],
          ],
        });
      }
      if (R) {
        const k = der[i];
        const c = mover(R, T + ASE_GAP, y);
        nodos.push(...c.nodos);
        aristas.push(...c.aristas);
        aristas.push({
          id: k.id,
          punteada: k.punteada,
          pts: [
            [T, oh],
            [T, y + H / 2],
            [T + ASE_GAP, y + H / 2],
          ],
        });
        ancho = Math.max(ancho, T + ASE_GAP + R.w);
      }
      y += alto + ASE_FILA;
    }
    y += 6;
  }

  let alto = y;
  if (cajasHijos.length) {
    const desplaz = T - ccx;
    const busY = y + GY / 2;
    const top = y + GY;
    cajasHijos.forEach((c0, i) => {
      const k = hijos[i];
      const c = mover(c0, desplaz + xs[i], top);
      nodos.push(...c.nodos);
      aristas.push(...c.aristas);
      aristas.push({
        id: k.id,
        punteada: k.punteada,
        pts: [
          [T, oh],
          [T, busY],
          [c.cx, busY],
          [c.cx, top],
        ],
      });
    });
    ancho = Math.max(ancho, desplaz + cw);
    alto = top + filaH;
  }
  const placa = esRaiz
    ? { x: T - ow / 2 - LAT_GAP - PLACA_W, y: (oh - PLACA_H) / 2 }
    : undefined;
  return { w: ancho, h: alto, cx: T, nodos, aristas, placa };
}

function trazo(pts: Punto[], r = 12): string {
  const p = pts.filter(
    (q, i) => i === 0 || q[0] !== pts[i - 1][0] || q[1] !== pts[i - 1][1],
  );
  if (!p.length) return "";
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [ax, ay] = p[i - 1];
    const [bx, by] = p[i];
    const [cx, cy] = p[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay);
    const l2 = Math.hypot(cx - bx, cy - by);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const p1x = bx - ((bx - ax) / l1) * rr;
    const p1y = by - ((by - ay) / l1) * rr;
    const p2x = bx + ((cx - bx) / l2) * rr;
    const p2y = by + ((cy - by) / l2) * rr;
    d += ` L${p1x},${p1y} Q${bx},${by} ${p2x},${p2y}`;
  }
  const u = p[p.length - 1];
  d += ` L${u[0]},${u[1]}`;
  return d;
}

/* ───────────────────────────────── Vista ───────────────────────────────── */

type Vista = { x: number; y: number; k: number };
type Pendiente =
  | { tipo: "ajustar" }
  | { tipo: "centrar"; id: string }
  | { tipo: "visible"; id: string }
  | null;

const K_MIN = 0.1;
const K_MAX = 2.4;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export default function OrganigramaHnes({
  oscuro,
  onClose,
}: {
  oscuro: boolean;
  onClose: () => void;
}) {
  const [abiertos, setAbiertos] = useState<Set<string>>(abiertosIniciales);
  const [vista, setVista] = useState<Vista>({ x: 0, y: 0, k: 0.6 });
  const [animar, setAnimar] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [destello, setDestello] = useState<string | null>(null);
  const [consulta, setConsulta] = useState("");
  const [resIdx, setResIdx] = useState(0);
  const [buscando, setBuscando] = useState(false);
  const [modo, setModo] = useState<"mapa" | "indice">("mapa");
  const [tam, setTam] = useState({ w: 0, h: 0 });
  const [leyenda, setLeyenda] = useState(true);
  const [acuerdo, setAcuerdo] = useState(false);
  const [listo, setListo] = useState(false);

  const vpRef = useRef<HTMLDivElement | null>(null);
  const busRef = useRef<HTMLInputElement | null>(null);
  const vistaRef = useRef(vista);
  useEffect(() => {
    vistaRef.current = vista;
  }, [vista]);
  const pendiente = useRef<Pendiente>({ tipo: "ajustar" });
  const punteros = useRef(new Map<number, { x: number; y: number }>());
  const arrastre = useRef<{
    movido: boolean;
    x0: number;
    y0: number;
    dist?: number;
  }>({ movido: false, x0: 0, y0: 0 });

  const caja = useMemo(() => disponer(ARBOL.raiz, abiertos), [abiertos]);
  const posPorId = useMemo(
    () => new Map(caja.nodos.map((p) => [p.n.id, p])),
    [caja],
  );

  const color = useCallback(
    (a: AreaOrg) => (oscuro ? AREAS_ORG[a].oscuro : AREAS_ORG[a].claro),
    [oscuro],
  );

  /* Tamaño del lienzo */
  useEffect(() => {
    const el = vpRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setTam({ w: el.clientWidth, h: el.clientHeight }),
    );
    ro.observe(el);
    setTam({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, [modo]);

  const encuadrar = useCallback(
    (bx: number, by: number, bw: number, bh: number, kMax = 1.1, pad0 = 56) => {
      if (!tam.w || !tam.h) return;
      const pad = tam.w < 640 ? 12 : pad0;
      const panel = sel && tam.w > 900 ? 360 : 0;
      const aw = tam.w - panel;
      const k = clamp(
        Math.min((aw - pad * 2) / bw, (tam.h - pad * 2 - 70) / bh, kMax),
        K_MIN,
        K_MAX,
      );
      setAnimar(true);
      setVista({
        k,
        x: aw / 2 - (bx + bw / 2) * k,
        y: (tam.h - 70) / 2 - (by + bh / 2) * k + 10,
      });
    },
    [tam, sel],
  );

  const limitesRama = useCallback(
    (id: string) => {
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      for (const p of caja.nodos) {
        let q: Nodo | null = p.n;
        let dentro = false;
        while (q) {
          if (q.id === id) {
            dentro = true;
            break;
          }
          q = q.padre;
        }
        if (!dentro) continue;
        x0 = Math.min(x0, p.x);
        y0 = Math.min(y0, p.y);
        x1 = Math.max(x1, p.x + p.w);
        y1 = Math.max(y1, p.y + p.h);
      }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    },
    [caja],
  );

  /* Acciones pendientes tras recalcular el layout */
  useEffect(() => {
    const p = pendiente.current;
    if (!p || !tam.w) return;
    pendiente.current = null;
    if (p.tipo === "ajustar") {
      encuadrar(0, 0, caja.w, caja.h, 1);
      if (!listo) setTimeout(() => setListo(true), 30);
    } else if (p.tipo === "centrar") {
      const pos = posPorId.get(p.id);
      if (!pos) return;
      const k = Math.max(vistaRef.current.k, 0.95);
      const panel = tam.w > 900 ? 360 : 0;
      setAnimar(true);
      setVista({
        k,
        x: (tam.w - panel) / 2 - (pos.x + pos.w / 2) * k,
        y: tam.h / 2 - (pos.y + pos.h / 2) * k,
      });
    } else if (p.tipo === "visible") {
      const b = limitesRama(p.id);
      if (!isFinite(b.w)) return;
      const v = vistaRef.current;
      const sx = b.x * v.k + v.x;
      const sy = b.y * v.k + v.y;
      const dentro =
        sx >= 20 &&
        sy >= 20 &&
        sx + b.w * v.k <= tam.w - 20 &&
        sy + b.h * v.k <= tam.h - 90;
      if (!dentro) encuadrar(b.x, b.y, b.w, b.h, v.k, 70);
    }
  }, [caja, tam, posPorId, encuadrar, limitesRama, listo]);

  /* Zoom */
  const zoomEn = useCallback(
    (f: number, px?: number, py?: number, anim = false) => {
      setVista((v) => {
        const cx = px ?? (vpRef.current?.clientWidth ?? 0) / 2;
        const cy = py ?? (vpRef.current?.clientHeight ?? 0) / 2;
        const k = clamp(v.k * f, K_MIN, K_MAX);
        return {
          k,
          x: cx - (cx - v.x) * (k / v.k),
          y: cy - (cy - v.y) * (k / v.k),
        };
      });
      setAnimar(anim);
    },
    [],
  );

  useEffect(() => {
    const el = vpRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      if (!e.ctrlKey && e.deltaMode === 0 && Math.abs(e.deltaX) > 0.5) {
        setAnimar(false);
        setVista((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
        return;
      }
      const f = Math.exp(
        -e.deltaY * (e.ctrlKey ? 0.01 : e.deltaMode === 1 ? 0.05 : 0.0016),
      );
      zoomEn(f, px, py);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomEn, modo]);

  /* Arrastre y pellizco */
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-no-pan]")) return;
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    arrastre.current = { movido: false, x0: e.clientX, y0: e.clientY };
    if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()];
      arrastre.current.dist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const prev = punteros.current.get(e.pointerId);
    if (!prev) return;
    const actual = { x: e.clientX, y: e.clientY };
    if (
      !arrastre.current.movido &&
      Math.hypot(
        actual.x - arrastre.current.x0,
        actual.y - arrastre.current.y0,
      ) > 5
    ) {
      arrastre.current.movido = true;
      try {
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      } catch {
        /* sin captura */
      }
    }
    if (!arrastre.current.movido) return;
    if (punteros.current.size === 1) {
      setAnimar(false);
      setVista((v) => ({
        ...v,
        x: v.x + actual.x - prev.x,
        y: v.y + actual.y - prev.y,
      }));
    } else if (punteros.current.size === 2) {
      punteros.current.set(e.pointerId, actual);
      const [a, b] = [...punteros.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = vpRef.current?.getBoundingClientRect();
      if (arrastre.current.dist && r)
        zoomEn(
          d / arrastre.current.dist,
          (a.x + b.x) / 2 - r.left,
          (a.y + b.y) / 2 - r.top,
        );
      arrastre.current.dist = d;
      return;
    }
    punteros.current.set(e.pointerId, actual);
  };
  const onPointerUp = (e: RPointerEvent<HTMLDivElement>) => {
    punteros.current.delete(e.pointerId);
    if (punteros.current.size < 2) arrastre.current.dist = undefined;
  };

  /* Abrir / cerrar ramas y enfocar */
  const alternar = (id: string) => {
    if (arrastre.current.movido) return;
    setAbiertos((s) => {
      const t = new Set(s);
      if (t.has(id)) {
        t.delete(id);
      } else {
        t.add(id);
        pendiente.current = { tipo: "visible", id };
      }
      return t;
    });
  };

  const enfocar = useCallback((id: string) => {
    const n = ARBOL.porId.get(id);
    if (!n) return;
    setModo("mapa");
    setAbiertos((s) => {
      const t = new Set(s);
      for (const a of ancestros(n)) t.add(a.id);
      return t;
    });
    setSel(id);
    setDestello(id);
    setTimeout(() => setDestello((d) => (d === id ? null : d)), 2400);
    pendiente.current = { tipo: "centrar", id };
  }, []);

  const expandirTodo = () => {
    setAbiertos(new Set(TODOS_CON_HIJOS));
    pendiente.current = { tipo: "ajustar" };
  };
  const contraer = () => {
    setAbiertos(abiertosIniciales());
    setSel(null);
    pendiente.current = { tipo: "ajustar" };
  };
  const ajustar = () => encuadrar(0, 0, caja.w, caja.h, 1);

  /* Búsqueda */
  const q = normalizar(consulta.trim());
  const resultados = useMemo(() => {
    if (q.length < 2) return [] as Nodo[];
    const partes = q.split(/\s+/);
    return ARBOL.lista
      .filter((n) => partes.every((p) => n.clave.includes(p)))
      .slice(0, 14);
  }, [q]);
  const coincide = useMemo(
    () => new Set(resultados.map((n) => n.id)),
    [resultados],
  );

  /* Camino resaltado (desde Dirección hasta la selección) */
  const camino = useMemo(() => {
    const s = new Set<string>();
    const n = sel ? ARBOL.porId.get(sel) : null;
    if (n) {
      s.add(n.id);
      for (const a of ancestros(n)) s.add(a.id);
    }
    return s;
  }, [sel]);

  /* Teclado */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const enCampo = (e.target as HTMLElement)?.tagName === "INPUT";
      if (acuerdo) {
        if (e.key === "Escape") setAcuerdo(false);
        return;
      }
      if (e.key === "Escape") {
        if (enCampo && consulta) {
          setConsulta("");
          return;
        }
        if (sel) setSel(null);
        else onClose();
        return;
      }
      if (enCampo) return;
      if (e.key === "/") {
        e.preventDefault();
        busRef.current?.focus();
      } else if (modo === "mapa" && (e.key === "+" || e.key === "="))
        zoomEn(1.25, undefined, undefined, true);
      else if (modo === "mapa" && e.key === "-")
        zoomEn(0.8, undefined, undefined, true);
      else if (modo === "mapa" && e.key === "0") ajustar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Bloquear el scroll de la página de fondo mientras está abierto.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const nodoSel = sel ? (ARBOL.porId.get(sel) ?? null) : null;

  /* ─────────────── Render ─────────────── */
  return (
    <div
      className="orgh"
      data-tema={oscuro ? "oscuro" : "claro"}
      role="dialog"
      aria-modal="true"
      aria-label="Organigrama institucional"
    >
      <style>{CSS}</style>

      {/* Encabezado */}
      <header className="orgh-hero">
        <span className="orgh-hero-fondo" aria-hidden="true">
          <span className="orgh-aro" />
          <span className="orgh-disco" />
        </span>
        <div className="orgh-hero-tit">
          <span className="orgh-logo" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="9" y="2.5" width="6" height="5" rx="1.2" />
              <rect x="2.5" y="16.5" width="6" height="5" rx="1.2" />
              <rect x="9" y="16.5" width="6" height="5" rx="1.2" />
              <rect x="15.5" y="16.5" width="6" height="5" rx="1.2" />
              <path d="M12 7.5v5M5.5 16.5v-4h13v4M12 12.5v4" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2>Organigrama institucional</h2>
            <p>Hospital Nacional El Salvador · {ORGANIGRAMA_VIGENCIA}</p>
          </div>
        </div>
        <div className="orgh-chips">
          <button
            type="button"
            className="orgh-chip-acu"
            onClick={() => setAcuerdo(true)}
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5M9 13h6M9 17h4" />
            </svg>
            Acuerdo N.° {ACUERDO_ORGANIGRAMA.numero}
          </button>
          <span>
            <b>{TOTAL_UNIDADES}</b> dependencias
          </span>
        </div>
        <div className="orgh-hero-acc">
          <div className="orgh-busca" data-no-pan>
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={busRef}
              value={consulta}
              placeholder="Buscar unidad, servicio, sección…"
              onChange={(e) => {
                setConsulta(e.target.value);
                setResIdx(0);
                setBuscando(true);
              }}
              onFocus={() => setBuscando(true)}
              onBlur={() => setTimeout(() => setBuscando(false), 150)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setResIdx((i) => Math.min(i + 1, resultados.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setResIdx((i) => Math.max(i - 1, 0));
                } else if (e.key === "Enter" && resultados[resIdx]) {
                  enfocar(resultados[resIdx].id);
                  setConsulta("");
                  setBuscando(false);
                  (e.target as HTMLInputElement).blur();
                }
              }}
              aria-label="Buscar en el organigrama"
            />
            {consulta ? (
              <button
                type="button"
                className="orgh-x"
                onClick={() => setConsulta("")}
                aria-label="Limpiar búsqueda"
              >
                ×
              </button>
            ) : (
              <kbd>/</kbd>
            )}
            {buscando && q.length >= 2 ? (
              <div className="orgh-res" role="listbox">
                {resultados.length ? (
                  resultados.map((n, i) => (
                    <button
                      key={n.id}
                      type="button"
                      role="option"
                      aria-selected={i === resIdx}
                      className={i === resIdx ? "act" : ""}
                      onMouseEnter={() => setResIdx(i)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        enfocar(n.id);
                        setConsulta("");
                        setBuscando(false);
                        busRef.current?.blur();
                      }}
                    >
                      <span
                        className="dot"
                        style={{ background: color(n.area) }}
                      />
                      <span className="txt">
                        <span className="nom">{n.nombre}</span>
                        <span className="ruta">
                          {ancestros(n)
                            .slice(-2)
                            .map((a) =>
                              a.relacion === "raiz" ? "Dirección" : a.corto,
                            )
                            .join(" › ") || "Nivel superior"}
                        </span>
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="vacio">
                    Sin coincidencias para «{consulta.trim()}».
                  </p>
                )}
              </div>
            ) : null}
          </div>
          <div className="orgh-seg" role="tablist" aria-label="Tipo de vista">
            <button
              type="button"
              role="tab"
              aria-selected={modo === "mapa"}
              className={modo === "mapa" ? "on" : ""}
              onClick={() => {
                setModo("mapa");
                pendiente.current = { tipo: "ajustar" };
              }}
            >
              Mapa
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modo === "indice"}
              className={modo === "indice" ? "on" : ""}
              onClick={() => setModo("indice")}
            >
              Índice
            </button>
          </div>
          <button
            type="button"
            className="orgh-cerrar"
            onClick={onClose}
            aria-label="Cerrar organigrama"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      </header>

      {modo === "mapa" ? (
        <div
          ref={vpRef}
          className={`orgh-vp${listo ? " listo" : ""}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{
            backgroundPosition: `${vista.x}px ${vista.y}px`,
            backgroundSize: `${26 * vista.k}px ${26 * vista.k}px`,
          }}
        >
          <div
            className={`orgh-mundo${animar ? " anim" : ""}`}
            style={{
              width: caja.w,
              height: caja.h,
              transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.k})`,
            }}
          >
            <svg
              className="orgh-lineas"
              width={caja.w}
              height={caja.h}
              aria-hidden="true"
            >
              {caja.aristas.map((a) => (
                <path
                  key={a.id}
                  d={trazo(a.pts)}
                  className={`${a.punteada ? "pt" : ""}${camino.has(a.id) ? " hi" : ""}`}
                />
              ))}
              {caja.aristas
                .filter((a) => camino.has(a.id))
                .map((a) => (
                  <path key={`f-${a.id}`} d={trazo(a.pts)} className="flujo" />
                ))}
            </svg>
            {caja.placa ? (
              <button
                type="button"
                className="orgh-placa"
                style={{
                  left: caja.placa.x,
                  top: caja.placa.y,
                  width: PLACA_W,
                  height: PLACA_H,
                }}
                onClick={() => {
                  if (!arrastre.current.movido) setAcuerdo(true);
                }}
                title="Ver el acuerdo firmado"
              >
                <span className="sello" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <small>Respaldo oficial</small>
                <b>Acuerdo N.° {ACUERDO_ORGANIGRAMA.numero}</b>
                <span>
                  Firmado por la Dra. Miranda · {ACUERDO_ORGANIGRAMA.fechaCorta}
                </span>
              </button>
            ) : null}
            {caja.nodos.map((p) => {
              const n = p.n;
              const kids = hijosDe(n);
              const abierto = abiertos.has(n.id);
              const esRaiz = n.relacion === "raiz";
              const atenuado = q.length >= 2 && !coincide.has(n.id);
              const estilo = {
                left: p.x,
                top: p.y,
                width: p.w,
                height: p.h,
                "--ac": color(n.area),
                animationDelay: listo
                  ? "0ms"
                  : `${Math.min(n.nivel, 4) * 70}ms`,
              } as CSSProperties;
              return (
                <div
                  key={n.id}
                  className={`orgh-card${esRaiz ? " raiz" : ""}${sel === n.id ? " sel" : ""}${destello === n.id ? " flash" : ""}${atenuado ? " dim" : ""}${q.length >= 2 && coincide.has(n.id) ? " match" : ""}${n.punteada ? " coord" : ""}`}
                  style={estilo}
                  onClick={() => {
                    if (arrastre.current.movido) return;
                    setSel(n.id === sel ? null : n.id);
                  }}
                  title={n.nombre}
                >
                  <span className="bar" />
                  <span className="cir" aria-hidden="true" />
                  {esRaiz ? (
                    <>
                      <span className="tipo">
                        Hospital Nacional El Salvador
                      </span>
                      <span className="nom">{n.nombre}</span>
                      <span className="div" />
                      <span className="sub">{n.sub}</span>
                    </>
                  ) : (
                    <>
                      <span className="tipo">{n.tipo}</span>
                      <span className="nom">{n.corto}</span>
                    </>
                  )}
                  {kids.length ? (
                    <button
                      type="button"
                      className={`tog${abierto ? " ab" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        alternar(n.id);
                      }}
                      aria-label={
                        abierto
                          ? `Cerrar ${n.nombre}`
                          : `Abrir ${n.nombre} (${kids.length} dependencias)`
                      }
                      aria-expanded={abierto}
                    >
                      {abierto ? "−" : `+${n.total}`}
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Barra de herramientas */}
          <div className="orgh-tools" data-no-pan>
            <button
              type="button"
              onClick={() => zoomEn(0.8, undefined, undefined, true)}
              aria-label="Alejar"
            >
              −
            </button>
            <button
              type="button"
              className="pct"
              onClick={() => zoomEn(1 / vista.k, undefined, undefined, true)}
              title="Tamaño real"
            >
              {Math.round(vista.k * 100)}%
            </button>
            <button
              type="button"
              onClick={() => zoomEn(1.25, undefined, undefined, true)}
              aria-label="Acercar"
            >
              +
            </button>
            <span className="sep" />
            <button
              type="button"
              className="txt"
              onClick={ajustar}
              title="Ver todo (tecla 0)"
            >
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
              <span>Ver todo</span>
            </button>
            <button
              type="button"
              className="txt"
              onClick={expandirTodo}
              title="Abrir todas las ramas"
            >
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 3v18M3 12h18" />
              </svg>
              <span>Expandir todo</span>
            </button>
            <button
              type="button"
              className="txt"
              onClick={contraer}
              title="Volver a la vista resumida"
            >
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
              </svg>
              <span>Resumen</span>
            </button>
          </div>

          {/* Leyenda */}
          <div className={`orgh-ley${leyenda ? "" : " cerr"}`} data-no-pan>
            <button
              type="button"
              className="ley-tit"
              onClick={() => setLeyenda((v) => !v)}
              aria-expanded={leyenda}
            >
              Áreas {leyenda ? "▾" : "▸"}
            </button>
            {leyenda ? (
              <>
                {(Object.keys(AREAS_ORG) as AreaOrg[]).map((a) => (
                  <span key={a} className="ley-it">
                    <i style={{ background: color(a) }} />
                    {AREAS_ORG[a].nombre}
                  </span>
                ))}
                <span className="ley-it">
                  <svg width="22" height="6" aria-hidden="true">
                    <path d="M1 3h20" className="ley-l" />
                  </svg>
                  Dependencia jerárquica
                </span>
                <span className="ley-it">
                  <svg width="22" height="6" aria-hidden="true">
                    <path d="M1 3h20" className="ley-l pt" />
                  </svg>
                  Coordinación
                </span>
              </>
            ) : null}
          </div>

          {/* Minimapa */}
          <Minimapa
            caja={caja}
            vista={vista}
            tam={tam}
            color={color}
            sel={sel}
            onIr={(wx, wy) => {
              setAnimar(false);
              setVista((v) => ({
                ...v,
                x: tam.w / 2 - wx * v.k,
                y: tam.h / 2 - wy * v.k,
              }));
            }}
          />

          {!listo ? null : (
            <p className="orgh-ayuda" aria-hidden="true">
              Arrastre para moverse · rueda o pellizco para acercar · toque{" "}
              <b>+</b> en una tarjeta para abrir su rama
            </p>
          )}
        </div>
      ) : (
        <Indice consulta={q} color={color} onVer={enfocar} />
      )}

      {acuerdo ? <HojaAcuerdo onClose={() => setAcuerdo(false)} /> : null}

      {/* Panel de detalle */}
      {nodoSel && modo === "mapa" ? (
        <aside
          className="orgh-panel"
          data-no-pan
          style={{ "--ac": color(nodoSel.area) } as CSSProperties}
        >
          <button
            type="button"
            className="orgh-panel-x"
            onClick={() => setSel(null)}
            aria-label="Cerrar detalle"
          >
            ×
          </button>
          <span className="pill">{AREAS_ORG[nodoSel.area].nombre}</span>
          <p className="ptipo">
            {nodoSel.relacion === "raiz" ? "Máxima autoridad" : nodoSel.tipo}
          </p>
          <h3>{nodoSel.nombre}</h3>
          {nodoSel.sub ? <p className="psub">con {nodoSel.sub}</p> : null}
          <nav className="miga" aria-label="Ubicación">
            {ancestros(nodoSel).map((a) => (
              <button key={a.id} type="button" onClick={() => enfocar(a.id)}>
                {a.relacion === "raiz" ? "Dirección" : a.corto}
              </button>
            ))}
          </nav>
          {nodoSel.total ? (
            <div className="pdatos">
              <div>
                <b>{hijosDe(nodoSel).length}</b>
                <span>dependencias directas</span>
              </div>
              <div>
                <b>{nodoSel.total}</b>
                <span>en toda la rama</span>
              </div>
            </div>
          ) : null}
          {nodoSel.relacion === "asesora" ? (
            <p className="nota">Unidad asesora de Dirección.</p>
          ) : null}
          {nodoSel.punteada ? (
            <p className="nota">
              Relación de coordinación (línea punteada en el organigrama
              oficial).
            </p>
          ) : null}
          {nodoSel.padre && nodoSel.relacion !== "asesora" ? (
            <p className="nota">
              Depende de{" "}
              <button
                type="button"
                className="lnk"
                onClick={() => enfocar(nodoSel.padre!.id)}
              >
                {nodoSel.padre.relacion === "raiz"
                  ? "Dirección"
                  : nodoSel.padre.nombre}
              </button>
            </p>
          ) : null}
          {hijosDe(nodoSel).length ? (
            <>
              <p className="plist-tit">Dependencias directas</p>
              <ul className="plist">
                {hijosDe(nodoSel).map((k) => (
                  <li key={k.id}>
                    <button type="button" onClick={() => enfocar(k.id)}>
                      <i style={{ background: color(k.area) }} />
                      <span>{k.nombre}</span>
                      {k.total ? <em>{k.total}</em> : null}
                    </button>
                  </li>
                ))}
              </ul>
              {!abiertos.has(nodoSel.id) ? (
                <button
                  type="button"
                  className="pbtn"
                  onClick={() => alternar(nodoSel.id)}
                >
                  Abrir esta rama en el mapa
                </button>
              ) : null}
            </>
          ) : null}
        </aside>
      ) : null}
    </div>
  );
}

/* ──────────────────────────── Acuerdo firmado ──────────────────────────── */

function HojaAcuerdo({ onClose }: { onClose: () => void }) {
  const [escaneo, setEscaneo] = useState(false);
  const [ampliado, setAmpliado] = useState(false);
  const A = ACUERDO_ORGANIGRAMA;
  return (
    <div
      className="orgh-acu"
      role="dialog"
      aria-modal="true"
      aria-label={`Acuerdo N.° ${A.numero}`}
      onClick={onClose}
    >
      <div className="hoja" onClick={(e) => e.stopPropagation()}>
        <div className="banda" />
        <button
          type="button"
          className="cerrar"
          onClick={onClose}
          aria-label="Cerrar acuerdo"
        >
          ×
        </button>
        <div className="cab">
          <div className="minsal">
            Ministerio
            <br />
            de Salud
          </div>
          <div className="hnes">
            <b>HOSPITAL</b>
            <small>NACIONAL</small>
            <b>EL SALVADOR</b>
          </div>
        </div>
        {escaneo ? (
          <div className="scan">
            <p className="scan-nota">
              Documento escaneado original.{" "}
              <button type="button" onClick={() => setAmpliado((v) => !v)}>
                {ampliado ? "Reducir" : "Ampliar"}
              </button>
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={A.escaneo}
              alt={`Acuerdo N.° ${A.numero} escaneado, firmado por ${A.firmante}`}
              className={ampliado ? "amp" : ""}
              onClick={() => setAmpliado((v) => !v)}
            />
          </div>
        ) : (
          <div className="cuerpo">
            <span className="oficial">Documento oficial</span>
            <p className="lugar">{A.lugarFecha}</p>
            <h3>{A.titulo}</h3>
            <p className="num">ACUERDO N.° {A.numero}</p>
            <p>{A.preambulo}</p>
            {A.considerandos.map((t, i) => (
              <div key={i} className="cons">
                <b>{["I", "II", "III", "IV"][i]}.</b> {t}
              </div>
            ))}
            <p className="pl">Por lo tanto,</p>
            <div className="acuerda">
              <b>ACUERDA:</b>
              {A.acuerda.map((t, i) => (
                <p key={i}>
                  <b>{["I", "II", "III", "IV"][i]}.</b> {t} <b>COMUNÍQUESE.</b>
                </p>
              ))}
            </div>
            <p className="dul">DIOS · UNIÓN · LIBERTAD</p>
            <div className="firma">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={A.firmaSello}
                alt={`Firma de ${A.firmante} y sello de Dirección`}
              />
            </div>
            <p className="fn">
              <b>{A.firmante}</b>
              {A.cargo}
            </p>
          </div>
        )}
        <div className="pie">
          <button type="button" onClick={() => setEscaneo((v) => !v)}>
            {escaneo
              ? "Ver documento redibujado"
              : "Ver documento escaneado original"}
          </button>
          <button type="button" className="p" onClick={onClose}>
            Ver el organigrama →
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────── Minimapa ─────────────────────────────── */

function Minimapa({
  caja,
  vista,
  tam,
  color,
  sel,
  onIr,
}: {
  caja: Caja;
  vista: Vista;
  tam: { w: number; h: number };
  color: (a: AreaOrg) => string;
  sel: string | null;
  onIr: (wx: number, wy: number) => void;
}) {
  const MW = 196;
  const MH = 124;
  const s = Math.min(MW / caja.w, MH / caja.h);
  const ox = (MW - caja.w * s) / 2;
  const oy = (MH - caja.h * s) / 2;
  const arr = useRef(false);
  const ir = (e: RPointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onIr((e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s);
  };
  const vx = (-vista.x / vista.k) * s + ox;
  const vy = (-vista.y / vista.k) * s + oy;
  const vw = (tam.w / vista.k) * s;
  const vh = (tam.h / vista.k) * s;
  return (
    <div className="orgh-mini" data-no-pan>
      <svg
        width={MW}
        height={MH}
        onPointerDown={(e) => {
          arr.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          ir(e);
        }}
        onPointerMove={(e) => arr.current && ir(e)}
        onPointerUp={() => (arr.current = false)}
        role="img"
        aria-label="Minimapa del organigrama"
      >
        {caja.nodos.map((p) => (
          <rect
            key={p.n.id}
            x={ox + p.x * s}
            y={oy + p.y * s}
            width={Math.max(2, p.w * s)}
            height={Math.max(1.5, p.h * s)}
            rx={1}
            fill={color(p.n.area)}
            opacity={sel === p.n.id ? 1 : 0.75}
          />
        ))}
        <rect className="mvp" x={vx} y={vy} width={vw} height={vh} rx={3} />
      </svg>
    </div>
  );
}

/* ──────────────────────────────── Índice ──────────────────────────────── */

function Indice({
  consulta,
  color,
  onVer,
}: {
  consulta: string;
  color: (a: AreaOrg) => string;
  onVer: (id: string) => void;
}) {
  const [cerrados, setCerrados] = useState<Set<string>>(() => new Set());
  const visibles = useMemo(() => {
    if (consulta.length < 2) return null;
    const partes = consulta.split(/\s+/);
    const s = new Set<string>();
    for (const n of ARBOL.lista) {
      if (partes.every((p) => n.clave.includes(p))) {
        s.add(n.id);
        for (const a of ancestros(n)) s.add(a.id);
      }
    }
    return s;
  }, [consulta]);

  const fila = (n: Nodo, prof: number): ReactNode => {
    if (visibles && !visibles.has(n.id)) return null;
    const kids = [...(n.lateral ? [n.lateral] : []), ...hijosDe(n)];
    const cerrado = !visibles && cerrados.has(n.id);
    return (
      <li key={n.id}>
        <div
          className="ifila"
          style={
            {
              paddingLeft: 10 + prof * 22,
              "--ac": color(n.area),
            } as CSSProperties
          }
        >
          {kids.length ? (
            <button
              type="button"
              className="chev"
              onClick={() =>
                setCerrados((s) => {
                  const t = new Set(s);
                  if (t.has(n.id)) t.delete(n.id);
                  else t.add(n.id);
                  return t;
                })
              }
              aria-label={cerrado ? "Abrir" : "Cerrar"}
              aria-expanded={!cerrado}
            >
              {cerrado ? "▸" : "▾"}
            </button>
          ) : (
            <span className="chev vac" />
          )}
          <i className="idot" />
          <button
            type="button"
            className="inom"
            onClick={() => onVer(n.id)}
            title="Ver en el mapa"
          >
            <span
              className={
                visibles &&
                consulta &&
                n.clave.includes(consulta.split(/\s+/)[0])
                  ? "m"
                  : ""
              }
            >
              {n.nombre}
              {n.sub ? ` · ${n.sub}` : ""}
            </span>
            <small>
              {n.relacion === "raiz"
                ? "Máxima autoridad"
                : n.relacion === "asesora"
                  ? `${n.tipo} · asesora`
                  : n.tipo}
            </small>
          </button>
          {n.total ? <em className="icnt">{n.total}</em> : null}
        </div>
        {kids.length && !cerrado ? (
          <ul>{kids.map((k) => fila(k, prof + 1))}</ul>
        ) : null}
      </li>
    );
  };

  return (
    <div className="orgh-indice">
      <div className="orgh-indice-in">
        <p className="ind-ayuda">Toque un nombre para ubicarlo en el mapa.</p>
        <ul className="iraiz">{fila(ARBOL.raiz, 0)}</ul>
      </div>
    </div>
  );
}

/* ───────────────────────────────── Estilos ───────────────────────────────── */

const CSS = `
.orgh{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;font-family:inherit;
  --bg1:#0B1A33;--bg2:#102A52;--card1:#142B50;--card2:#22487F;--borde:rgba(255,255,255,.13);--txt:#F5F7FA;--mut:#9DB4D3;
  --linea:rgba(157,180,211,.55);--hi:#8FC1FF;--vidrio:rgba(15,30,58,.82);--vborde:rgba(255,255,255,.12);--punto:rgba(255,255,255,.07);
  --sombra:0 10px 30px -12px rgba(0,0,0,.6);color:var(--txt);background:radial-gradient(1200px 700px at 50% 0%,var(--bg2),var(--bg1));
  animation:orgh-entra .35s cubic-bezier(.2,.8,.2,1)}
.orgh[data-tema="claro"]{--bg1:#E3E9F2;--bg2:#F3F6FB;--card1:#FFFFFF;--card2:#F4F7FC;--borde:#D3DCE9;--txt:#0F1B2D;--mut:#5B6B82;
  --linea:#9AAEC9;--hi:#2F6FB5;--vidrio:rgba(255,255,255,.88);--vborde:#D3DCE9;--punto:rgba(27,58,107,.10);--sombra:0 10px 26px -14px rgba(15,27,45,.35)}
@keyframes orgh-entra{from{opacity:0;transform:scale(.985)}to{opacity:1;transform:none}}
.orgh button{font:inherit;color:inherit;cursor:pointer}
.orgh-hero{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;padding:14px 18px;
  background:linear-gradient(120deg,#1B3A6B,#2F6FB5);color:#fff;box-shadow:0 6px 24px -10px rgba(0,0,0,.5);z-index:3}
.orgh-hero-fondo{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.orgh-aro{position:absolute;right:-60px;top:-90px;width:260px;height:260px;border-radius:50%;border:34px solid rgba(255,255,255,.05);pointer-events:none}
.orgh-disco{position:absolute;left:32%;bottom:-120px;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,.04);pointer-events:none}
.orgh-hero-tit{position:relative;display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 280px}
.orgh-logo{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);flex:none}
.orgh-hero h2{margin:0;font-size:19px;font-weight:800;letter-spacing:-.01em;line-height:1.15}
.orgh-hero p{margin:2px 0 0;font-size:12px;color:#D6E4F7;line-height:1.3}
.orgh-chips{position:relative;display:flex;gap:6px}
.orgh-chips span{font-size:11.5px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);white-space:nowrap}
.orgh-chips b{font-weight:800}
.orgh-chips .orgh-chip-acu{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;padding:4px 11px;border-radius:999px;color:#fff;
  background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.45);white-space:nowrap;box-shadow:0 0 0 3px rgba(143,193,255,.18)}
.orgh-chips .orgh-chip-acu:hover{background:rgba(255,255,255,.3)}
.orgh .orgh-placa{color:#1B3A6B}
.orgh-placa{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:1px;text-align:left;
  padding:10px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.4);background:linear-gradient(135deg,#FDFCF8,#EFE9DA);color:#1B3A6B;
  box-shadow:var(--sombra);transition:left .5s cubic-bezier(.2,.8,.2,1),top .5s cubic-bezier(.2,.8,.2,1),transform .2s;animation:orgh-pop .45s cubic-bezier(.2,.8,.2,1) backwards}
.orgh-placa:hover{transform:translateY(-2px)}
.orgh-placa small{font-size:9.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#2F6FB5}
.orgh-placa b{font-size:14.5px;font-weight:800}
.orgh-placa span:last-child{font-size:11px;color:#5B6B82}
.orgh-placa .sello{position:absolute;right:-11px;top:-11px;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#2F6FB5;color:#fff;
  box-shadow:0 4px 10px -3px rgba(0,0,0,.5)}
.orgh-acu{position:absolute;inset:0;z-index:30;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:28px 14px;
  background:rgba(6,14,30,.62);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);animation:orgh-fade .25s ease both}
.orgh-acu .hoja{position:relative;width:min(780px,100%);border-radius:18px;overflow:hidden;background:#FDFCF8;color:#16233a;
  box-shadow:0 40px 90px -30px rgba(0,0,0,.8);animation:orgh-pop .4s cubic-bezier(.2,.8,.2,1) both}
.orgh-acu .banda{height:10px;background:linear-gradient(90deg,#1B3A6B,#2F6FB5)}
.orgh-acu .cerrar{position:absolute;right:14px;top:22px;width:34px;height:34px;border-radius:10px;border:0;background:#EFEBE1;color:#5B6B82;font-size:22px;line-height:1}
.orgh-acu .cab{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:20px 64px 12px 40px;border-bottom:1px solid #E6E1D4}
.orgh-acu .minsal{font-family:Georgia,"Times New Roman",serif;font-size:13px;color:#1B3A6B;text-transform:uppercase;letter-spacing:.06em;line-height:1.25}
.orgh-acu .hnes{font-family:Georgia,"Times New Roman",serif;color:#1B3A6B;text-align:center;line-height:1.05;letter-spacing:.08em}
.orgh-acu .hnes b{display:block;font-size:21px;font-weight:500}
.orgh-acu .hnes small{display:block;font-size:9.5px;letter-spacing:.32em}
.orgh-acu .cuerpo{position:relative;padding:22px 56px 26px;font-size:14.3px;line-height:1.65}
.orgh-acu .cuerpo p{margin:0 0 10px}
.orgh-acu .oficial{position:absolute;right:26px;top:16px;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#2F6FB5;
  border:1.5px solid #2F6FB5;border-radius:999px;padding:3px 10px}
.orgh-acu .lugar{color:#5B6B82;font-size:13px;padding-right:140px}
.orgh-acu h3{font-family:Georgia,"Times New Roman",serif;font-weight:500;font-size:27px;margin:6px 0 0;color:#1B3A6B}
.orgh-acu .num{font-size:12px;font-weight:800;letter-spacing:.14em;color:#2F6FB5;margin-bottom:14px!important}
.orgh-acu .cons{border-left:3px solid #2F6FB5;padding:2px 0 2px 16px;margin:0 0 12px;color:#2a3850;text-align:justify}
.orgh-acu .pl{margin-top:4px!important}
.orgh-acu .acuerda{background:#EEF3FA;border-radius:12px;padding:12px 16px}
.orgh-acu .acuerda b{color:#1B3A6B}
.orgh-acu .acuerda p{margin:4px 0 0;text-align:justify}
.orgh-acu .dul{text-align:center;font-family:Georgia,"Times New Roman",serif;letter-spacing:.3em;font-size:12px;color:#5B6B82;margin:18px 0 0!important}
.orgh-acu .firma{display:flex;justify-content:center}
.orgh-acu .firma img{height:128px;width:auto;mix-blend-mode:multiply}
.orgh-acu .fn{text-align:center;font-size:13px;margin:-2px 0 0!important;color:#2a3850}
.orgh-acu .fn b{display:block;font-size:14.5px;color:#16233a}
.orgh-acu .scan{padding:14px 18px;max-height:70vh;overflow:auto;background:#EDEAE2}
.orgh-acu .scan-nota{margin:0 0 10px;font-size:12.5px;color:#5B6B82}
.orgh-acu .scan-nota button{border:0;background:none;padding:0;color:#2F6FB5;font-weight:700;text-decoration:underline}
.orgh-acu .scan img{display:block;width:100%;max-width:640px;margin:0 auto;border-radius:6px;box-shadow:0 8px 24px -12px rgba(0,0,0,.4);cursor:zoom-in}
.orgh-acu .scan img.amp{max-width:none;width:160%;cursor:zoom-out}
.orgh-acu .pie{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;padding:14px 24px;background:#F3F0E7;border-top:1px solid #E6E1D4}
.orgh-acu .pie button{font-size:13px;font-weight:700;border-radius:10px;padding:9px 14px;border:1px solid #C9D4E4;background:#fff;color:#1B3A6B}
.orgh-acu .pie button.p{background:#1B3A6B;color:#fff;border-color:#1B3A6B}
.orgh-hero-acc{display:flex;align-items:center;gap:8px;flex:1 1 420px;justify-content:flex-end;position:relative;z-index:2}
.orgh-busca{position:relative;display:flex;align-items:center;gap:8px;flex:1 1 220px;max-width:380px;height:38px;padding:0 10px 0 12px;border-radius:12px;
  background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.24);color:#fff}
.orgh-busca:focus-within{background:rgba(255,255,255,.2);border-color:rgba(255,255,255,.5)}
.orgh-busca input{flex:1;min-width:0;height:100%;background:transparent;border:0;outline:0;color:#fff;font:inherit;font-size:13.5px}
.orgh-busca input::placeholder{color:rgba(255,255,255,.7)}
.orgh-busca kbd{font:inherit;font-size:11px;padding:1px 6px;border-radius:6px;border:1px solid rgba(255,255,255,.35);color:rgba(255,255,255,.8)}
.orgh-x{background:none;border:0;font-size:20px;line-height:1;opacity:.85;padding:0 2px}
.orgh-res{position:absolute;top:44px;left:0;right:0;max-height:min(60vh,420px);overflow:auto;padding:6px;border-radius:14px;background:var(--vidrio);
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid var(--vborde);box-shadow:var(--sombra);color:var(--txt);z-index:20}
.orgh-res button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:8px 10px;border:0;border-radius:10px;background:none}
.orgh-res button.act{background:rgba(127,160,214,.18)}
.orgh-res .dot{width:9px;height:9px;border-radius:50%;flex:none}
.orgh-res .txt{display:flex;flex-direction:column;min-width:0}
.orgh-res .nom{font-size:13px;font-weight:600;line-height:1.25}
.orgh-res .ruta{font-size:11px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.orgh-res .vacio{margin:0;padding:10px;font-size:12.5px;color:var(--mut)}
.orgh-seg{display:flex;padding:3px;border-radius:11px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2)}
.orgh-seg button{border:0;background:none;padding:6px 12px;border-radius:8px;font-size:12.5px;font-weight:700;color:rgba(255,255,255,.85)}
.orgh-seg button.on{background:#fff;color:#1B3A6B;box-shadow:0 2px 8px -2px rgba(0,0,0,.3)}
.orgh-cerrar{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.12)}
.orgh-cerrar:hover{background:rgba(255,255,255,.22)}

.orgh-vp{position:relative;flex:1;overflow:hidden;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;
  background-image:radial-gradient(circle,var(--punto) 1.2px,transparent 1.3px)}
.orgh-vp:active{cursor:grabbing}
.orgh-mundo{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.orgh-mundo.anim{transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.orgh-lineas{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
.orgh-lineas path{fill:none;stroke:var(--linea);stroke-width:1.7;stroke-linejoin:round;transition:d .5s cubic-bezier(.2,.8,.2,1),stroke .3s;animation:orgh-fade .5s ease both}
.orgh-lineas path.pt{stroke-dasharray:6 6}
.orgh-lineas path.hi{stroke:var(--hi);stroke-width:2.8}
.orgh-lineas path.flujo{stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-dasharray:1 14;opacity:.9;animation:orgh-flujo 1.1s linear infinite}
.orgh[data-tema="claro"] .orgh-lineas path.flujo{stroke:#9CC6FF}
@keyframes orgh-flujo{to{stroke-dashoffset:-30}}
@keyframes orgh-fade{from{opacity:0}to{opacity:1}}

.orgh-card{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:3px;padding:10px 14px 10px 18px;
  border-radius:14px;border:1px solid var(--borde);background:linear-gradient(135deg,var(--card1),var(--card2));box-shadow:var(--sombra);
  overflow:visible;cursor:pointer;transition:left .5s cubic-bezier(.2,.8,.2,1),top .5s cubic-bezier(.2,.8,.2,1),opacity .25s,box-shadow .2s,transform .2s;
  animation:orgh-pop .45s cubic-bezier(.2,.8,.2,1) backwards}
@keyframes orgh-pop{from{opacity:0;transform:translateY(-8px) scale(.96)}to{opacity:1;transform:none}}
.orgh-card:hover{box-shadow:0 0 0 1px var(--ac),0 14px 32px -12px rgba(0,0,0,.55);transform:translateY(-1px)}
.orgh-card .bar{position:absolute;left:0;top:0;bottom:0;width:5px;border-radius:14px 0 0 14px;background:var(--ac)}
.orgh-card .cir{position:absolute;inset:0;border-radius:14px;overflow:hidden;pointer-events:none}
.orgh-card .cir::before{content:"";position:absolute;right:-26px;top:-30px;width:86px;height:86px;border-radius:50%;border:12px solid rgba(255,255,255,.045)}
.orgh-card .cir::after{content:"";position:absolute;right:30px;bottom:-34px;width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.035)}
.orgh[data-tema="claro"] .orgh-card .cir::before{border-color:rgba(47,111,181,.06)}
.orgh[data-tema="claro"] .orgh-card .cir::after{background:rgba(47,111,181,.05)}
.orgh-card .tipo{position:relative;font-size:10px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--ac);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.orgh-card .nom{position:relative;font-size:13px;font-weight:650;line-height:1.22;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.orgh-card.coord{border-style:dashed}
.orgh-card.raiz{padding:14px 20px 14px 24px;align-items:center;text-align:center;
  background:linear-gradient(135deg,#1B3A6B,#2F6FB5);border-color:rgba(255,255,255,.25);color:#fff}
.orgh-card.raiz .tipo{color:#CFE0F7}
.orgh-card.raiz .nom{font-size:20px;font-weight:800;letter-spacing:.01em}
.orgh-card.raiz .div{width:60%;height:1px;background:rgba(255,255,255,.3);margin:3px 0}
.orgh-card.raiz .sub{position:relative;font-size:12.5px;color:#E3EDFB;font-weight:600}
.orgh-card.raiz .bar{display:none}
.orgh-card.sel{box-shadow:0 0 0 2.5px var(--ac),0 0 0 7px color-mix(in srgb,var(--ac) 22%,transparent),0 18px 40px -14px rgba(0,0,0,.6);z-index:2}
.orgh-card.flash{animation:orgh-flash 1.2s ease 2}
@keyframes orgh-flash{0%,100%{box-shadow:0 0 0 2.5px var(--ac),0 0 0 7px color-mix(in srgb,var(--ac) 22%,transparent)}50%{box-shadow:0 0 0 2.5px var(--ac),0 0 0 18px color-mix(in srgb,var(--ac) 0%,transparent)}}
.orgh-card.dim{opacity:.28}
.orgh-card.match{box-shadow:0 0 0 2px var(--ac),var(--sombra)}
.orgh-card .tog{position:absolute;left:50%;bottom:-12px;transform:translateX(-50%);min-width:26px;height:24px;padding:0 8px;border-radius:999px;
  border:1px solid var(--borde);background:var(--ac);color:#fff;font-size:11.5px;font-weight:800;line-height:22px;box-shadow:0 4px 10px -4px rgba(0,0,0,.5);z-index:3;transition:transform .15s}
.orgh-card .tog:hover{transform:translateX(-50%) scale(1.1)}
.orgh-card .tog.ab{background:var(--card2);color:var(--txt);font-size:15px;line-height:20px}

.orgh-tools{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:5px;border-radius:14px;
  background:var(--vidrio);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid var(--vborde);box-shadow:var(--sombra);z-index:4;max-width:calc(100% - 24px)}
.orgh-tools button{display:flex;align-items:center;gap:6px;height:34px;min-width:34px;justify-content:center;border:0;border-radius:10px;background:none;font-size:18px;font-weight:700;padding:0 8px;white-space:nowrap}
.orgh-tools button:hover{background:rgba(127,160,214,.18)}
.orgh-tools button.pct{font-size:12px;min-width:52px;color:var(--mut)}
.orgh-tools button.txt{font-size:12.5px}
.orgh-tools .sep{width:1px;height:22px;background:var(--vborde);margin:0 4px}
.orgh-ley{position:absolute;left:14px;bottom:16px;display:flex;flex-direction:column;gap:5px;padding:10px 12px;border-radius:14px;
  background:var(--vidrio);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid var(--vborde);box-shadow:var(--sombra);z-index:4;font-size:11.5px}
.orgh-ley .ley-tit{border:0;background:none;padding:0;text-align:left;font-size:10.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--mut)}
.orgh-ley .ley-it{display:flex;align-items:center;gap:8px;white-space:nowrap}
.orgh-ley i{width:10px;height:10px;border-radius:3px;flex:none}
.orgh-ley .ley-l{stroke:var(--linea);stroke-width:2}
.orgh-ley .ley-l.pt{stroke-dasharray:4 4}
.orgh-mini{position:absolute;right:14px;bottom:16px;padding:6px;border-radius:14px;background:var(--vidrio);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
  border:1px solid var(--vborde);box-shadow:var(--sombra);z-index:4;cursor:crosshair;line-height:0}
.orgh-mini .mvp{fill:rgba(143,193,255,.12);stroke:var(--hi);stroke-width:1.5}
.orgh-ayuda{position:absolute;top:12px;left:50%;transform:translateX(-50%);margin:0;padding:6px 12px;border-radius:999px;font-size:11.5px;color:var(--mut);
  background:var(--vidrio);border:1px solid var(--vborde);white-space:nowrap;pointer-events:none;animation:orgh-ayuda 7s ease both}
@keyframes orgh-ayuda{0%{opacity:0}8%,80%{opacity:1}100%{opacity:0}}

.orgh-panel{position:absolute;right:14px;top:86px;bottom:160px;width:330px;overflow:auto;padding:18px 18px 16px;border-radius:18px;z-index:5;
  background:var(--vidrio);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid var(--vborde);box-shadow:var(--sombra);
  animation:orgh-panel .35s cubic-bezier(.2,.8,.2,1) both;border-top:4px solid var(--ac)}
@keyframes orgh-panel{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}
.orgh-panel-x{position:absolute;right:10px;top:8px;border:0;background:none;font-size:22px;line-height:1;color:var(--mut)}
.orgh-panel .pill{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:3px 9px;border-radius:999px;
  color:var(--ac);background:color-mix(in srgb,var(--ac) 14%,transparent);border:1px solid color-mix(in srgb,var(--ac) 35%,transparent)}
.orgh-panel .ptipo{margin:12px 0 2px;font-size:11px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.08em}
.orgh-panel h3{margin:0;font-size:18px;font-weight:800;line-height:1.25}
.orgh-panel .psub{margin:4px 0 0;font-size:13px;color:var(--mut)}
.orgh-panel .miga{display:flex;flex-wrap:wrap;gap:4px;margin-top:10px}
.orgh-panel .miga button{border:1px solid var(--vborde);background:none;border-radius:8px;padding:2px 8px;font-size:11px;color:var(--mut)}
.orgh-panel .miga button:hover{color:var(--txt);border-color:var(--ac)}
.orgh-panel .pdatos{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.orgh-panel .pdatos div{padding:10px;border-radius:12px;background:color-mix(in srgb,var(--ac) 9%,transparent);border:1px solid var(--vborde)}
.orgh-panel .pdatos b{display:block;font-size:22px;font-weight:800;color:var(--ac);line-height:1}
.orgh-panel .pdatos span{font-size:11px;color:var(--mut)}
.orgh-panel .nota{margin:10px 0 0;font-size:12.5px;color:var(--mut)}
.orgh-panel .lnk{border:0;background:none;padding:0;color:var(--hi);font-weight:700;text-decoration:underline;text-underline-offset:2px}
.orgh-panel .plist-tit{margin:16px 0 6px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.orgh-panel .plist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}
.orgh-panel .plist button{display:flex;align-items:center;gap:9px;width:100%;text-align:left;border:0;background:none;padding:7px 8px;border-radius:9px;font-size:12.5px}
.orgh-panel .plist button:hover{background:rgba(127,160,214,.15)}
.orgh-panel .plist i{width:8px;height:8px;border-radius:50%;flex:none}
.orgh-panel .plist span{flex:1}
.orgh-panel .plist em{font-style:normal;font-size:11px;color:var(--mut)}
.orgh-panel .pbtn{margin-top:12px;width:100%;height:36px;border-radius:11px;border:0;background:var(--ac);color:#fff;font-weight:700;font-size:13px}

.orgh-indice{flex:1;overflow:auto;padding:18px 14px 40px}
.orgh-indice-in{max-width:880px;margin:0 auto;padding:14px 10px;border-radius:18px;background:var(--vidrio);border:1px solid var(--vborde);box-shadow:var(--sombra)}
.orgh-indice ul{list-style:none;margin:0;padding:0}
.orgh-indice .ind-ayuda{margin:0 0 8px 12px;font-size:12px;color:var(--mut)}
.orgh-indice .ifila{display:flex;align-items:center;gap:8px;padding-top:3px;padding-bottom:3px;padding-right:10px;border-radius:10px}
.orgh-indice .ifila:hover{background:rgba(127,160,214,.12)}
.orgh-indice .chev{width:20px;height:20px;border:0;background:none;color:var(--mut);font-size:12px;flex:none;padding:0}
.orgh-indice .chev.vac{display:inline-block}
.orgh-indice .idot{width:9px;height:9px;border-radius:3px;background:var(--ac);flex:none}
.orgh-indice .inom{flex:1;display:flex;flex-direction:column;align-items:flex-start;border:0;background:none;text-align:left;padding:4px 0;font-size:13.5px;font-weight:600;min-width:0}
.orgh-indice .inom small{font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ac)}
.orgh-indice .inom .m{background:color-mix(in srgb,var(--ac) 22%,transparent);border-radius:4px;padding:0 3px}
.orgh-indice .icnt{font-style:normal;font-size:11px;color:var(--mut);padding:2px 8px;border-radius:999px;border:1px solid var(--vborde)}

@media (max-width:900px){
  .orgh-panel{left:10px;right:10px;width:auto;top:auto;bottom:70px;max-height:52%}
  .orgh-ley{display:none}
}
@media (max-width:640px){
  .orgh-hero{padding:10px 12px;gap:8px}
  .orgh-hero h2{font-size:16px}
  .orgh-hero p{font-size:11px}
  .orgh-chips span{display:none}
  .orgh-chips{order:3}
  .orgh-acu{padding:10px 8px}
  .orgh-acu .cab{padding:16px 54px 10px 20px}
  .orgh-acu .cuerpo{padding:18px 20px 22px;font-size:13.6px}
  .orgh-acu .oficial{position:static;display:inline-block;margin-bottom:8px}
  .orgh-acu .lugar{padding-right:0}
  .orgh-acu h3{font-size:22px}
  .orgh-logo{width:34px;height:34px}
  .orgh-hero-acc{flex-basis:100%;position:static}
  .orgh-hero-tit{padding-right:46px}
  .orgh-cerrar{position:absolute;top:10px;right:12px;width:36px;height:36px}
  .orgh-seg button{padding:6px 9px}
  .orgh-mini{display:none}
  .orgh-tools button.txt span{display:none}
  .orgh-ayuda{display:none}
}
@media (prefers-reduced-motion:reduce){
  .orgh,.orgh *{animation:none!important;transition:none!important}
}
`;
