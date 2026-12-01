"use client";

// DECORACION NAVIDENA DE TEMPORADA (sutil). Guirnalda de lucecitas en el borde
// superior y unos pocos copos de nieve que caen despacio. Es solo adorno:
// - No captura clics (pointer-events: none) y queda debajo de los modales.
// - Solo anima transform/opacity (barato para la GPU); con "reducir movimiento"
//   del sistema se queda quieta y sin nieve.
// - Se enciende sola del 1 de diciembre al 6 de enero (hora de El Salvador) y
//   se apaga sola despues; no hay que tocar nada cada ano.
import { useEffect, useState } from "react";

function enTemporadaNavidena(ahora: Date): boolean {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/El_Salvador",
    month: "numeric",
    day: "numeric",
  }).formatToParts(ahora);
  const mes = Number(partes.find((p) => p.type === "month")?.value);
  const dia = Number(partes.find((p) => p.type === "day")?.value);
  return mes === 12 || (mes === 1 && dia <= 6);
}

// Tonos suaves que armonizan con la paleta azul de PULSO (claro y oscuro):
// rojo apagado, verde salvia, azul PULSO, hielo y blanco.
const COLORES_LUCES = ["#d9656b", "#6fb08a", "#2f6fb5", "#9db4d3", "#f5f7fa"];
const TOTAL_LUCES = 28;
const COPOS = Array.from({ length: 16 }, (_, i) => ({
  izquierda: (i * 61 + 7) % 100,
  tamano: 3 + (i % 3),
  duracion: 14 + ((i * 7) % 10),
  retraso: -((i * 3.7) % 20),
  deriva: (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 6),
}));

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
      <div className="pulso-navidad-guirnalda">
        {Array.from({ length: TOTAL_LUCES }, (_, i) => (
          <span
            key={i}
            className="pulso-navidad-luz"
            style={{
              background: COLORES_LUCES[i % COLORES_LUCES.length],
              color: COLORES_LUCES[i % COLORES_LUCES.length],
              animationDelay: `${(i % 7) * 0.45}s`,
              transform: `translateY(${Math.round(Math.sin((i / (TOTAL_LUCES - 1)) * Math.PI * 6) * 3) + 4}px)`,
            }}
          />
        ))}
      </div>
      <div className="pulso-navidad-nieve">
        {COPOS.map((c, i) => (
          <span
            key={i}
            className="pulso-navidad-copo"
            style={
              {
                left: `${c.izquierda}%`,
                width: c.tamano,
                height: c.tamano,
                animationDuration: `${c.duracion}s`,
                animationDelay: `${c.retraso}s`,
                "--deriva": `${c.deriva}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
