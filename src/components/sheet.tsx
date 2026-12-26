"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { roundButton } from "./styles";

type DialogProps = { open: boolean; onExited: () => void; onClose: () => void; className: string; labelledBy?: string; label?: string; alert?: boolean; tall?: boolean; children: ReactNode };

/**
 * Enfoca el campo principal. En pantallas táctiles, un campo sin teclado del celular (`inputMode="none"`) no se enfoca:
 * no ahorra ningún toque, y el iPhone mueve la pantalla para mostrarlo y los toques caen en otro lugar.
 */
export function focusMain(root: HTMLElement | null) {
  const field = root?.querySelector<HTMLElement>("[data-autofocus]");
  if (!field || (field.inputMode === "none" && window.matchMedia("(pointer: coarse)").matches)) return false;
  field.focus();
  return true;
}

/** Mantiene el diálogo montado mientras se anima su salida. */
function usePresence(open: boolean) {
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);
  return [present, useCallback(() => setPresent(false), [])] as const;
}

/** Diálogo modal nativo. Se monta en <body> para no heredar los colores de una cabecera verde. */
function Modal({ open, onExited, onClose, className, labelledBy, label, alert, tall, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      // showModal enfoca el botón de cerrar; el campo principal ahorra un toque.
      focusMain(dialog);
      return;
    }
    // La duración sale del CSS: con movimiento reducido es casi cero.
    const timer = setTimeout(
      () => {
        // Cerrar antes de desmontar devuelve el foco a quien lo abrió.
        dialog.close();
        onExited();
      },
      parseFloat(getComputedStyle(dialog).animationDuration) * 1000 || 0,
    );
    return () => clearTimeout(timer);
  }, [open, onExited]);
  return (
    <dialog
      ref={ref}
      className={className}
      role={alert ? "alertdialog" : undefined}
      aria-labelledby={labelledBy}
      aria-label={label}
      data-tall={tall || undefined}
      data-closing={open ? undefined : ""}
      // Mientras sale no recibe toques: evita guardar dos veces.
      inert={!open}
      onCancel={(e) => {
        // Escape cierra sin animación; se cierra igual que con el botón.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClose={(e) => {
        // El cierre llega tarde: si ya se volvió a abrir, no cuenta.
        if (e.target === e.currentTarget && !e.currentTarget.open) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </dialog>
  );
}

/** Hoja con título. Con `bare`, el contenido trae su propia cabecera y ocupa toda la altura. */
export function Sheet({ open, onClose, title, bare = false, children }: { open: boolean; onClose: () => void; title: string; bare?: boolean; children: ReactNode }) {
  const titleId = useId();
  const t = useTranslations("tx");
  const [present, onExited] = usePresence(open);
  if (!present) return null;
  if (bare) {
    return createPortal(
      <Modal open={open} onExited={onExited} onClose={onClose} className="sheet" label={title} tall>
        {children}
      </Modal>,
      document.body,
    );
  }
  return createPortal(
    <Modal open={open} onExited={onExited} onClose={onClose} className="sheet" labelledBy={titleId}>
      <div className="flex max-h-[calc(100dvh-16px)] flex-col">
        <header className="flex items-center gap-3 p-3.5">
          <button type="button" onClick={onClose} className={roundButton} aria-label={t("close")}>
            <X size={20} strokeWidth={2.2} aria-hidden />
          </button>
          <h2 id={titleId} className="min-w-0 text-[1.25rem] leading-tight font-bold tracking-[-0.02em]">
            {title}
          </h2>
        </header>
        <div className="overflow-x-hidden overflow-y-auto px-3.5 pt-1 pb-3.5">{children}</div>
      </div>
    </Modal>,
    document.body,
  );
}

/** Pregunta corta que interrumpe: confirmar un borrado. */
export function ConfirmDialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const titleId = useId();
  const [present, onExited] = usePresence(open);
  if (!present) return null;
  return createPortal(
    <Modal open={open} onExited={onExited} onClose={onClose} className="confirm" labelledBy={titleId} alert>
      <div className="flex flex-col gap-2 p-[18px] pt-6 text-center">
        <h2 id={titleId} className="text-[1.25rem] leading-tight font-bold tracking-[-0.02em]">
          {title}
        </h2>
        {children}
      </div>
    </Modal>,
    document.body,
  );
}
