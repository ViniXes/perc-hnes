"use client";

// Logo del Hospital Nacional El Salvador para el encabezado del menu lateral.
// Usa la version azul en modo claro y la blanca en modo oscuro (recortadas sin
// margen en public/menu/). En temporada navidena (1 dic - 6 ene, hora de El
// Salvador; mismo criterio que la decoracion de nieve) le pone un gorrito
// navideno sutil sobre la "H" de HOSPITAL.
import { useEffect, useState, type CSSProperties } from "react";
import { enTemporadaNavidena } from "@/components/decoracion-navidena";

export function GorritoNavideno({ style }: { style?: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 40 34"
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={style ?? { left: "20.5%", top: "-19%", width: "12%", transform: "rotate(16deg)" }}
    >
      {/* Gorro espejado: la punta con el pompon cae hacia la izquierda. */}
      <g transform="translate(40 0) scale(-1 1)">
      <path d="M5 26 C8 14 16 4 26 5 C33 6 36 12 35 19 C33 15 30 13 27 14 C25 18 27 23 31 26 Z" fill="#c62828" />
      <path d="M12 24 C15 15 20 9 26 8" fill="none" stroke="#ef5350" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      {/* Borde de peluche */}
      <rect x="2" y="23.5" width="32" height="7" rx="3.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
      {/* Pompon */}
      <circle cx="34" cy="21.5" r="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
      </g>
    </svg>
  );
}

export function useTemporadaNavidena(): boolean {
  const [navidad, setNavidad] = useState(false);
  useEffect(() => {
    const revisar = () => setNavidad(enTemporadaNavidena(new Date()));
    revisar();
    const id = window.setInterval(revisar, 60 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);
  return navidad;
}

// Nombre del saludo del encabezado ("Buenas tardes, Hcardoza") con el gorrito
// sobre la primera letra, solo en temporada navidena.
export function NombreConGorrito({ nombre }: { nombre: string }) {
  const navidad = useTemporadaNavidena();
  if (!navidad || !nombre) return <>{nombre}</>;
  const primera = Array.from(nombre)[0];
  const resto = nombre.slice(primera.length);
  return (
    <>
      <span className="relative inline-block">
        {primera}
        <GorritoNavideno style={{ left: "0.02em", top: "-0.3em", width: "0.78em", transform: "rotate(18deg)" }} />
      </span>
      {resto}
    </>
  );
}

export default function LogoHospitalMenu({ oscuro }: { oscuro: boolean }) {
  const navidad = useTemporadaNavidena();

  return (
    <div className="relative mx-auto w-[150px] desk:w-[140px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={oscuro ? "/menu/hnes-blanco.png" : "/menu/hnes.png"}
        alt="Hospital Nacional El Salvador"
        width={544}
        height={177}
        className="block h-auto w-full select-none"
        draggable={false}
      />
      {navidad ? <GorritoNavideno /> : null}
    </div>
  );
}
