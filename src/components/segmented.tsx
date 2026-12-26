import type { ReactNode } from "react";

const TRACK = "relative grid rounded-full bg-cell p-[3px]";
/** Una opción del selector. Sirve igual para enlaces, botones y etiquetas con radio. */
export function segmentClass(active: boolean) {
  return `relative flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-1.5 text-center text-support leading-tight transition-colors duration-200 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
    active ? "font-semibold" : "font-medium hover:bg-line"
  }`;
}

/** Selector de segmentos: caja común. `active` es la posición elegida: el fondo se desliza hasta ella. */
export function Segments({ columns, active, className = "", children }: { columns: 2 | 3 | 4; active: number; className?: string; children: ReactNode }) {
  return (
    <div className={`${TRACK} ${columns === 2 ? "grid-cols-2" : columns === 3 ? "grid-cols-3" : "grid-cols-4"} ${className}`}>
      {active < 0 ? null : (
        <span
          aria-hidden
          className="absolute inset-y-[3px] left-[3px] rounded-full bg-up shadow-knob transition-transform duration-250 ease-smooth-out"
          style={{ width: `calc((100% - 6px) / ${columns})`, transform: `translateX(${active * 100}%)` }}
        />
      )}
      {children}
    </div>
  );
}

/** Selector con radios, para formularios. */
export function RadioSegments<T extends string>({
  name,
  legend,
  showLegend = false,
  value,
  options,
  onChange,
}: {
  name: string;
  legend: string;
  showLegend?: boolean;
  value: T | undefined;
  options: { value: T; label: ReactNode; lang?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="min-w-0 flex-1">
      <legend className={showLegend ? "mb-2 font-semibold" : "sr-only"}>{legend}</legend>
      <Segments columns={options.length as 2 | 3 | 4} active={options.findIndex((o) => o.value === value)}>
        {options.map((o) => (
          <label key={o.value} lang={o.lang} className={segmentClass(value === o.value)}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </Segments>
    </fieldset>
  );
}
