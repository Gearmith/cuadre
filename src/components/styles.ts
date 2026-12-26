export const inputClass =
  "block w-full min-h-[50px] rounded-field border-[1.5px] border-rail bg-bg px-3.5 py-2 text-body text-ink placeholder:text-ink-soft transition-colors duration-150 focus-visible:border-primary focus-visible:outline-offset-0 aria-invalid:border-2 aria-invalid:border-danger";

const BUTTON_BASE =
  "inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-5 text-center text-body font-semibold transition duration-150 ease-smooth-out motion-safe:not-disabled:active:scale-[0.97] active:duration-80 cursor-pointer active:brightness-90 disabled:cursor-default";

export const buttonStyles = {
  primary: `${BUTTON_BASE} bg-primary text-on-primary hover:bg-primary-hover`,
  secondary: `${BUTTON_BASE} bg-cell text-ink hover:bg-cell-hover`,
  quiet: `${BUTTON_BASE} px-0! text-primary hover:underline`,
  danger: `${BUTTON_BASE} bg-danger text-on-danger`,
  dangerQuiet: `${BUTTON_BASE} bg-cell text-danger hover:bg-cell-hover`,
} as const;

/** Botón redondo de 50 px dentro de las hojas (cerrar, volver). */
export const roundButton = "flex size-[50px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-cell transition duration-150 ease-smooth-out motion-safe:not-disabled:active:scale-[0.95] active:duration-80 hover:bg-cell-hover active:brightness-90";

/** Enlace de texto junto a un título ("Ver todos"). */
export const textLink = "inline-flex min-h-11 shrink-0 items-center font-medium text-primary hover:underline";
