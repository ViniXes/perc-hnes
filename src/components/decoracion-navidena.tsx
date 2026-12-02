"use client";

// DECORACION NAVIDENA DE TEMPORADA (sutil). Nieve ligera que cae despacio:
// puntitos y copos de nieve con forma (❄, dibujados en SVG para que se vean
// igual en todos los equipos). Es solo adorno:
// - No captura clics (pointer-events: none) y queda debajo de los modales.
// - Solo anima transform/opacity (barato para la GPU); con "reducir movimiento"
//   del sistema no se muestra.
// - Se enciende sola del 1 de diciembre al 6 de enero (hora de El Salvador) y
//   se apaga sola despues; no hay que tocar nada cada ano.
import { useEffect, useState } from "react";

export function enTemporadaNavidena(ahora: Date): boolean {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/El_Salvador",
    month: "numeric",
    day: "numeric",
  }).formatToParts(ahora);
  const mes = Number(partes.find((p) => p.type === "month")?.value);
  const dia = Number(partes.find((p) => p.type === "day")?.value);
  return mes === 12 || (mes === 1 && dia <= 6);
}

// Cada 3 elementos, 2 son copos con forma y 1 es un puntito de nieve.
const COPOS = Array.from({ length: 10 }, (_, i) => {
  const conForma = i % 3 !== 2;
  return {
    conForma,
    izquierda: (i * 37 + 5) % 100,
    tamano: conForma ? 12 + ((i * 5) % 9) : 3 + (i % 3),
    duracion: (conForma ? 22 : 18) + ((i * 7) % 10),
    retraso: -((i * 2.7) % 27),
    deriva: (i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 8),
    giro: (i % 2 === 0 ? 1 : -1) * (120 + (i % 3) * 60),
  };
});

function CopoSvg() {
  // Copo de 6 brazos con pequenas ramitas. Se dibuja dos veces: abajo un
  // contorno claro (halo, solo visible en modo claro, para que resalte sobre
  // fondos y tarjetas) y encima el trazo del color del copo.
  const brazos = [0, 60, 120].map((a) => (
    <g key={a} transform={`rotate(${a})`}>
      <path d="M0 -10.5V10.5" />
      <path d="M-3 -8L0 -5.5L3 -8M-3 8L0 5.5L3 8" />
    </g>
  ));
  return (
    <svg viewBox="-12 -12 24 24" width="100%" height="100%" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="pulso-navidad-halo">{brazos}</g>
      <g stroke="currentColor">{brazos}</g>
    </svg>
  );
}

export default function DecoracionNavidena() {
  const [activa, setActiva] = useState(false);

  useEffect(() => {
    const revisar = () => setActiva(enTemporadaNavidena(new Date()));
    revisar();
    const id = window.setInterval(revisar, 60 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!activa) return null;

  return (
    <div className="pulso-navidad" aria-hidden="true">
      {COPOS.map((c, i) => (
        <span
          key={i}
          className={c.conForma ? "pulso-navidad-copo pulso-navidad-copo-forma" : "pulso-navidad-copo"}
          style={
            {
              left: `${c.izquierda}%`,
              width: c.tamano,
              height: c.tamano,
              animationDuration: `${c.duracion}s`,
              animationDelay: `${c.retraso}s`,
              "--deriva": `${c.deriva}px`,
              "--giro": `${c.giro}deg`,
            } as React.CSSProperties
          }
        >
          {c.conForma ? <CopoSvg /> : null}
        </span>
      ))}
    </div>
  );
}
