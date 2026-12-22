"use client";

import { useEffect } from "react";

/**
 * Continúa la pantalla de inicio del sistema hasta que la app responde. Sólo se ve en la app instalada,
 * y sus estilos en `globals.css` la quitan a los 5 segundos aunque la app no arranque.
 */
export function Splash() {
  useEffect(() => {
    document.documentElement.dataset.started = "";
  }, []);
  return <div aria-hidden className="splash" />;
}
