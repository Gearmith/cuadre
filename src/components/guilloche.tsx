/* Roseta y ondas de billete, calculadas una sola vez. Cada pantalla las dibuja una vez en
   <GuillocheDefs> y las tarjetas sólo las referencian, para no repetir miles de puntos. */

function rosette() {
  let d = "";
  for (const [R, r, dist, scale] of [
    [13, 5, 9, 100 / 17],
    [11, 4, 6, 46 / 13],
  ]) {
    const k = (R - r) / r;
    const steps = 130 * r;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2 * r;
      const x = scale * ((R - r) * Math.cos(a) + dist * Math.cos(k * a));
      const y = scale * ((R - r) * Math.sin(a) - dist * Math.sin(k * a));
      d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return d;
}

function waves() {
  let d = "";
  for (let line = 0; line < 6; line++) {
    for (let x = 0; x <= 350; x += 10) {
      d += `${x ? "L" : "M"}${x} ${(72 + line * 12 + 6 * Math.sin(x / 48 + line * 0.42)).toFixed(1)}`;
    }
  }
  return d;
}

const ROSE = rosette();
const WAVES = waves();

export function GuillocheDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <symbol id="rose" viewBox="-103 -103 206 206">
        <path d={ROSE} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
      </symbol>
      <symbol id="waves" viewBox="0 0 350 220" preserveAspectRatio="none">
        <path d={WAVES} fill="none" stroke="currentColor" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
      </symbol>
    </svg>
  );
}

/** Roseta decorativa. Nunca va detrás de textos ni cifras. */
export function Rose({ className = "" }: { className?: string }) {
  return (
    <svg className={`pointer-events-none text-white opacity-50 ${className}`} aria-hidden>
      <use href="#rose" />
    </svg>
  );
}

export function Waves() {
  return (
    <svg className="pointer-events-none absolute inset-0 size-full text-white opacity-15" aria-hidden>
      <use href="#waves" width="100%" height="100%" />
    </svg>
  );
}
