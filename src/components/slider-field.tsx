"use client";

import type { CSSProperties, ReactNode } from "react";
import { inputClass } from "./styles";

/** Deslizante con su valor exacto al lado. El campo acepta valores fuera del riel. */
export function SliderField({
  id,
  label,
  min,
  max,
  step,
  value,
  text,
  onSlide,
  onType,
  onLeave,
  children,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** Texto del campo exacto. */
  text: string;
  onSlide: (value: number) => void;
  onType: (text: string) => void;
  onLeave?: () => void;
  children?: ReactNode;
}) {
  const inRange = Math.min(max, Math.max(min, value));
  const percent = max > min ? ((inRange - min) / (max - min)) * 100 : 0;
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <input id={id} inputMode="decimal" autoComplete="off" value={text} onChange={(e) => onType(e.target.value)} onBlur={onLeave} className={`${inputClass} num w-[9.5rem]! shrink-0 text-right font-semibold`} />
      </div>
      <input type="range" aria-label={label} aria-valuetext={text} min={min} max={max} step={step} value={inRange} onChange={(e) => onSlide(Number(e.target.value))} className="slider" style={{ "--v": `${percent}%` } as CSSProperties} />
      {children}
    </div>
  );
}
