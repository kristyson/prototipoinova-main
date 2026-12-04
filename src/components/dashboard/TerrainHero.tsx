import { Link } from "@tanstack/react-router";
import { MapPin, Radio, RotateCcw } from "lucide-react";

import { motion } from "framer-motion";
import { useState } from "react";

type TerrainLevel = { depth: number; path: string };

function contourPath(depth: number) {
  const radius = 1 - depth * 0.88;
  const elevation = 74 * depth;
  const points = Array.from({ length: 64 }, (_, index) => {
    const angle = (index / 64) * 2 * Math.PI;
    const profile = 1 + 0.13 * Math.sin(3 * angle + 0.6) + 0.07 * Math.cos(5 * angle - 1.2);
    const x = 486 + depth * 51 + radius * profile * (326 * Math.cos(angle) + 92 * Math.sin(angle));
    const y = 189 - elevation + radius * profile * (78 * Math.sin(angle) - 31 * Math.cos(angle));
    return x.toFixed(1) + " " + y.toFixed(1);
  });
  return "M" + points.join("L") + "Z";
}

const contours: TerrainLevel[] = Array.from({ length: 20 }, (_, index) => {
  const depth = index / 19;
  return { depth, path: contourPath(depth) };
});

function TerrainIllustration() {
  const [replay, setReplay] = useState(0);
  return (
    <figure className="terrain-art">
      <svg
        className="terrain-drawing"
        viewBox="0 0 760 290"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="terrain-line-light" x1="0" x2="1" y1="1" y2="0">
            <stop stopColor="#56876d" />
            <stop offset="0.58" stopColor="#a5cf9c" />
            <stop offset="1" stopColor="#e2f5bc" />
          </linearGradient>
          <linearGradient id="terrain-line-sweep">
            <stop stopColor="#d5f29a" stopOpacity="0" />
            <stop offset="0.58" stopColor="#d5f29a" stopOpacity="0.38" />
            <stop offset="1" stopColor="#edffc5" />
          </linearGradient>
          {contours.map(({ path }, index) => (
            <path key={index} id={"terrain-contour-" + index} d={path} />
          ))}
        </defs>
        <g className="terrain-axes">
          <path d="M128 236H730M537 48v207" />
          <path d="M167 232v8m43-8v8m43-8v8m43-8v8m43-8v8m43-8v8m43-8v8m43-8v8m43-8v8m43-8v8m43-8v8m43-8v8m43-8v8" />
        </g>
        <g className="terrain-contours">
          {contours.map(({ depth }, index) => (
            <use
              key={index}
              href={"#terrain-contour-" + index}
              opacity={0.32 + depth * 0.51}
              strokeWidth={index % 5 === 0 ? 1.65 : 0.82}
            />
          ))}
        </g>
        <g className="terrain-sweep">
          {contours.map((_, index) => (
            <use key={index} href={"#terrain-contour-" + index} />
          ))}
        </g>
        <g key={replay} className="terrain-wave">
          {[...contours].reverse().map((_, index) => (
            <motion.use
              key={index}
              href={"#terrain-contour-" + (contours.length - index - 1)}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.86, 0] }}
              transition={{ delay: 0.38 + index * 0.045, duration: 0.5, ease: "easeInOut" }}
            />
          ))}
        </g>
        <path className="terrain-locator-line" d="M537 114V66l26-18h57" pathLength={1} />
        <circle className="terrain-locator-ring" cx="537" cy="114" r="15" />
        <circle className="terrain-locator" cx="537" cy="114" r="5.5" />
        <circle className="terrain-locator-lead" cx="620" cy="48" r="2.8" />
      </svg>
      <figcaption className="terrain-caption">
        Relevo ilustrativo
        <button
          type="button"
          className="terrain-replay"
          title="Rever animação do relevo"
          aria-label="Rever animação do relevo"
          onClick={() => setReplay((value) => value + 1)}
        >
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </figcaption>
    </figure>
  );
}

export function TerrainHero({
  scopeName,
  status,
}: {
  scopeName: string | undefined;
  status: { label: string; tone: string };
}) {
  return (
    <header className="terrain-hero">
      <div className="terrain-stage">
        <TerrainIllustration />
        <div className="terrain-copy">
          <h1>Monitoramento de encostas</h1>
          <p>Leituras locais para apoiar a priorização de vistorias da Defesa Civil.</p>
          <Link to="/mapa" className="terrain-map-link">
            <MapPin size={16} aria-hidden="true" /> Explorar mapa
          </Link>
        </div>
      </div>
      <div className="terrain-context">
        <div className="terrain-context-point">
          <Radio size={17} aria-hidden="true" />
          <strong>{scopeName}</strong>
          <span>Recife, PE</span>
        </div>
        <span className="terrain-status" data-tone={status.tone} role="status">
          <i aria-hidden="true" />
          {status.label}
        </span>
      </div>
    </header>
  );
}
