import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

type Href = Parameters<typeof Link>[0]["href"];

/** Pantalla: en celular todo va sobre el fondo; en computador la cabecera queda sobre el verde y el contenido en un panel. */
export function Page({ head, children }: { head: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="page-head flex flex-col md:pb-6">{head}</div>
      {children ? (
        <div className="mt-6 flex flex-col gap-7 md:-mx-8 md:mt-0 md:flex-1 md:gap-8 md:rounded-[28px] md:bg-bg md:px-8 md:py-7">{children}</div>
      ) : null}
    </div>
  );
}

/** Título de una sección principal, con sus acciones. */
export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex min-h-11 flex-wrap items-center justify-between gap-3">
      <h1 className="text-title">{title}</h1>
      {children}
    </header>
  );
}

/** Cabecera de una pantalla interior: botón de volver y nombre. */
export function BackHeader({ href, label, title, children }: { href: Href; label: string; title: string; children?: ReactNode }) {
  return (
    <header className="flex min-h-11 items-center gap-3">
      <Link href={href} aria-label={label} className="glass flex size-11 shrink-0 items-center justify-center rounded-full">
        <ChevronLeft size={22} aria-hidden />
      </Link>
      <h1 className="min-w-0 flex-1 truncate font-semibold">{title}</h1>
      {children}
    </header>
  );
}

/** Cifra principal de una pantalla con su rótulo. */
export function Figure({ label, value }: { label: ReactNode; value: string }) {
  return (
    <div>
      <p className="text-ink-soft">{label}</p>
      <p className={`figure ${value.length > 13 ? "text-title font-semibold!" : "text-display"} md:text-[4rem]`}>{value}</p>
    </div>
  );
}

export function SectionTitle({ id, children, action }: { id?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-1 flex flex-wrap items-center justify-between gap-x-3">
      <h2 id={id} className="flex min-h-11 items-center text-section">
        {children}
      </h2>
      {action}
    </div>
  );
}

/** Aviso suave: aquí no hay nada todavía y qué hacer. */
export function Hint({ children }: { children: ReactNode }) {
  return <p className="rounded-cell bg-cell px-4 py-4 text-support text-ink-soft">{children}</p>;
}
