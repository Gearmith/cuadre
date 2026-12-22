"use client";

import { usePathname } from "@/i18n/navigation";

/**
 * Da color a la barra de la hora y la batería en la app instalada. Desde iOS 26 el sistema toma ese color del
 * elemento fijo que está arriba de la página, y si no hay ninguno difumina la parte de arriba. Lee el color
 * declarado, así que la franja no pinta nada: su fondo se recorta a un texto que no tiene.
 * Debe cubrir todo el ancho y medir más de 10px.
 */
export function ClockStrip({ green = false }: { green?: boolean }) {
  return <div aria-hidden className={`pointer-events-none fixed inset-x-0 top-0 z-10 h-3 bg-clip-text md:bg-(--green-1) ${green ? "bg-(--green-1)" : "bg-bg"}`} />;
}

/** Verde en el Resumen, que empieza en verde; del color del fondo en las demás pantallas. */
export function AppClockStrip() {
  return <ClockStrip green={usePathname() === "/"} />;
}
