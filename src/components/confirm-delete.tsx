"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState, type ReactNode } from "react";
import type { ActionState } from "@/lib/types";
import { ConfirmDialog } from "./sheet";
import { buttonStyles } from "./styles";
import { FormAlert, SubmitButton } from "./ui";
import { useToast } from "./toast";

/** Botón de eliminar en dos pasos: abre una pregunta y sólo actúa al confirmar. */
export function ConfirmDelete({
  action,
  fields,
  label,
  icon,
  title,
  question,
  onDone,
  triggerClassName = `${buttonStyles.dangerQuiet} w-full`,
  confirmLabel,
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  fields: Record<string, string>;
  label: ReactNode;
  icon?: ReactNode;
  /** Título de la pregunta (por defecto, el texto del botón). */
  title?: string;
  question: string;
  onDone?: () => void;
  /** Estilo del botón inicial (por defecto: botón ancho con texto rojo). */
  triggerClassName?: string;
  /** Texto del botón de confirmar (por defecto "Sí, eliminar"). */
  confirmLabel?: string;
}) {
  const t = useTranslations();
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [state, formAction] = useActionState(async (prev: ActionState, form: FormData) => {
    const next = await action(prev, form);
    // Se avisa aquí y no en un efecto: al eliminar, la fila que contiene este botón ya puede haber desaparecido.
    if (next.ok) {
      setAsking(false);
      if (next.message) toast(t(next.message));
      onDone?.();
    }
    return next;
  }, {});

  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => setAsking(true)}>
        {icon}
        {label}
      </button>
      {asking ? (
        <ConfirmDialog title={title ?? String(label)} onClose={() => setAsking(false)}>
          <form action={formAction} className="flex flex-col gap-2">
            {Object.entries(fields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <p className="mb-3 text-ink-soft">{question}</p>
            {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
            <SubmitButton variant={confirmLabel ? "primary" : "danger"} pendingLabel="…" className="min-h-[52px]">
              {confirmLabel ?? t("tx.confirm")}
            </SubmitButton>
            <button type="button" className={`${buttonStyles.secondary} min-h-[52px]`} onClick={() => setAsking(false)}>
              {t("tx.cancel")}
            </button>
          </form>
        </ConfirmDialog>
      ) : null}
    </>
  );
}
