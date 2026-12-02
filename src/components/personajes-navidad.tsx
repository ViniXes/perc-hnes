"use client";

// PERSONAJES NAVIDENOS DEL ENCABEZADO (temporada 1 dic - 6 ene, hora de El
// Salvador). Un duende verde gruñón (dibujo ORIGINAL de PULSO, no es ningun
// personaje con derechos) y Santa suben desde el borde inferior de la tarjeta
// del saludo, saludan una vez cada uno, el duende le lanza una bola de nieve
// a Santa, Santa le responde con otra y los dos se vuelven a esconder. Solo adorno: sin clics, debajo del contenido, y se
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
      <path d="M34 36 L46 41 M66 36 L54 41" stroke="#2e4a2c" strokeWidth="3.2" strokeLinecap="round"/>
      <ellipse cx="42" cy="46" rx="4.5" ry="4" fill="#fff"/><ellipse cx="58" cy="46" rx="4.5" ry="4" fill="#fff"/>
      <circle cx="43" cy="47" r="2.2" fill="#2e4a2c"/><circle cx="57" cy="47" r="2.2" fill="#2e4a2c"/>
      <ellipse cx="50" cy="52" rx="3" ry="2" fill="#4f8a4c"/>
      <path d="M43 59 Q50 54 57 59" stroke="#2e4a2c" strokeWidth="2.4" fill="none" strokeLinecap="round"/>
      {/* Gorrito verde (pino oscuro para que contraste con la piel verde) */}
      <path d="M28 32 Q35 11 54 8 Q70 9 74 32Z" fill="#2e7d4f"/>
      <path d="M54 8 Q36 0 21 15 Q33 9 45 12Z" fill="#2e7d4f"/>
      <path d="M36 28 Q42 15 54 11" stroke="#4fa36f" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6"/>
      <rect x="24" y="27" width="54" height="9" rx="4.5" fill="#f8fafc"/>
      <circle cx="21" cy="16" r="5.5" fill="#f8fafc"/>
      <rect x="28" y="62" width="44" height="9" rx="4.5" fill="#d9656b"/>
      <rect x="36" y="62" width="4" height="9" fill="#fff"/><rect x="48" y="62" width="4" height="9" fill="#fff"/><rect x="60" y="62" width="4" height="9" fill="#fff"/>
      <path d="M62 69 L66 88 L72 86 L68 69Z" fill="#d9656b"/><rect x="64" y="78" width="5" height="3" fill="#fff" transform="rotate(-12 66 79)"/>
      <path d="M28 80 Q40 90 52 84" stroke="#5a9757" strokeWidth="9" fill="none" strokeLinecap="round"/>
      {/* Brazo que saluda (se mece desde el hombro) */}
      <g className="pulso-hero-brazo-duende" style={{ transformOrigin: "72px 76px" }}>
        <path d="M72 76 Q86 66 88 50" stroke="#64a160" strokeWidth="9" fill="none" strokeLinecap="round"/>
        <circle cx="88" cy="46" r="6.5" fill="#6fae6a"/>
        <path d="M84 40 L83 35 M88 39 L88 34 M92 40 L93 35" stroke="#4f8a4c" strokeWidth="2.4" strokeLinecap="round"/>
      </g>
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
      {/* Brazo que saluda, del lado izquierdo para no chocar con el pompon */}
      <g className="pulso-hero-brazo-santa" style={{ transformOrigin: "28px 84px" }}>
        <path d="M28 84 Q14 74 12 58" stroke="#c94a4f" strokeWidth="9" fill="none" strokeLinecap="round"/>
        <circle cx="12" cy="53" r="6.5" fill="#f8fafc"/>
      </g>
    </svg>
  );
}

export default function PersonajesNavidad() {
  const navidad = useTemporadaNavidena();
  if (!navidad) return null;
  return (
    <div className="pulso-hero-navidad" aria-hidden="true">
      <span className="pulso-hero-asoma pulso-hero-asoma-duende"><DuendeGrunon /></span>
      <span className="pulso-hero-asoma pulso-hero-asoma-santa"><Santa /></span>
      {/* Guerra de bolas de nieve: el duende lanza primero, Santa responde. */}
      <span className="pulso-hero-bola pulso-hero-bola-duende" />
      <span className="pulso-hero-bola pulso-hero-bola-santa" />
      <span className="pulso-hero-plaf pulso-hero-plaf-santa" />
      <span className="pulso-hero-plaf pulso-hero-plaf-duende" />
    </div>
  );
}
