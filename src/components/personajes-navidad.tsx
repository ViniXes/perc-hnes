"use client";

// PERSONAJES NAVIDENOS DEL ENCABEZADO (temporada 1 dic - 6 ene, hora de El
// Salvador). Un duende verde gruñón (dibujo ORIGINAL de PULSO, no es ningun
// personaje con derechos) y Santa asoman la cabeza desde el borde inferior de
// la tarjeta del saludo. Solo adorno: sin clics, debajo del contenido, y se
// oculta en pantallas angostas donde chocaria con el texto (ver globals.css).
import { useTemporadaNavidena } from "@/components/logo-hospital-menu";

function DuendeGrunon() {
  return (
    <svg viewBox="0 0 100 120" aria-hidden="true" className="pulso-hero-duende">
      <ellipse cx="38" cy="110" rx="9" ry="5" fill="#4f8a4c"/><ellipse cx="62" cy="110" rx="9" ry="5" fill="#4f8a4c"/>
      <ellipse cx="50" cy="82" rx="27" ry="28" fill="#6fae6a"/>
      <ellipse cx="50" cy="88" rx="16" ry="17" fill="#a9d49d"/>
      <path d="M28 42 L8 28 L30 50Z" fill="#6fae6a"/><path d="M72 42 L92 28 L70 50Z" fill="#6fae6a"/>
      <path d="M26 40 L14 32 L28 46Z" fill="#a9d49d"/><path d="M74 40 L86 32 L72 46Z" fill="#a9d49d"/>
      <ellipse cx="50" cy="46" rx="24" ry="21" fill="#6fae6a"/>
      <path d="M44 26 Q46 16 52 20 Q54 12 58 22" stroke="#4f8a4c" strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M34 36 L46 41 M66 36 L54 41" stroke="#2e4a2c" strokeWidth="3.2" strokeLinecap="round"/>
      <ellipse cx="42" cy="46" rx="4.5" ry="4" fill="#fff"/><ellipse cx="58" cy="46" rx="4.5" ry="4" fill="#fff"/>
      <circle cx="43" cy="47" r="2.2" fill="#2e4a2c"/><circle cx="57" cy="47" r="2.2" fill="#2e4a2c"/>
      <ellipse cx="50" cy="52" rx="3" ry="2" fill="#4f8a4c"/>
      <path d="M43 59 Q50 54 57 59" stroke="#2e4a2c" strokeWidth="2.4" fill="none" strokeLinecap="round"/>
      <rect x="28" y="62" width="44" height="9" rx="4.5" fill="#d9656b"/>
      <rect x="36" y="62" width="4" height="9" fill="#fff"/><rect x="48" y="62" width="4" height="9" fill="#fff"/><rect x="60" y="62" width="4" height="9" fill="#fff"/>
      <path d="M62 69 L66 88 L72 86 L68 69Z" fill="#d9656b"/><rect x="64" y="78" width="5" height="3" fill="#fff" transform="rotate(-12 66 79)"/>
      <path d="M26 82 Q50 92 74 82" stroke="#5a9757" strokeWidth="10" fill="none" strokeLinecap="round"/>
      <path d="M30 78 Q50 70 70 80" stroke="#64a160" strokeWidth="9" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

function Santa() {
  return (
    <svg viewBox="0 0 100 120" aria-hidden="true" className="pulso-hero-santa">
      <path d="M22 112 Q20 78 50 74 Q80 78 78 112Z" fill="#c94a4f"/>
      <rect x="22" y="96" width="56" height="8" fill="#2b2f3a"/>
      <rect x="44" y="94" width="12" height="12" rx="2" fill="none" stroke="#e9dcb4" strokeWidth="2"/>
      <rect x="47" y="76" width="6" height="20" fill="#fff"/>
      <circle cx="50" cy="50" r="20" fill="#f6d5b8"/>
      <path d="M30 52 Q31 84 50 86 Q69 84 70 52 Q61 63 50 61 Q39 63 30 52Z" fill="#fff"/>
      <ellipse cx="44" cy="59" rx="7" ry="4" fill="#fff"/><ellipse cx="56" cy="59" rx="7" ry="4" fill="#fff"/>
      <circle cx="50" cy="55" r="3.6" fill="#e8a39a"/>
      <path d="M40.5 48 q3 -3.5 6 0 M53.5 48 q3 -3.5 6 0" stroke="#3a2a22" strokeWidth="2" fill="none" strokeLinecap="round"/>
      <circle cx="37" cy="55" r="3" fill="#f0a0a0" opacity=".6"/><circle cx="63" cy="55" r="3" fill="#f0a0a0" opacity=".6"/>
      <path d="M30 40 Q32 16 56 14 Q76 16 84 34 L74 38 Q64 25 52 28 Q40 30 36 42Z" fill="#c94a4f"/>
      <rect x="28" y="35" width="44" height="9" rx="4.5" fill="#fff"/>
      <circle cx="84" cy="36" r="6" fill="#fff"/>
    </svg>
  );
}

export default function PersonajesNavidad() {
  const navidad = useTemporadaNavidena();
  if (!navidad) return null;
  return (
    <div className="pulso-hero-navidad" aria-hidden="true">
      <DuendeGrunon />
      <Santa />
    </div>
  );
}
