import type { ReactNode } from "react";
import { Page } from "./page";

export function Bar({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-field bg-cell motion-reduce:animate-none ${className}`} />;
}

/** Filas de una lista mientras cargan. */
export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex min-h-[62px] items-center gap-3 border-t border-line first:border-0">
          <Bar className="size-6 rounded-lg" />
          <Bar className="h-4 flex-1" />
          <Bar className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

/** Rótulo y cifra principal mientras cargan. */
export function FigureSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3 md:max-w-2xl">
      <Bar className="h-5 w-32" />
      <Bar className="h-12 w-60 max-w-full" />
      <Bar className="h-2.5 w-full" />
    </div>
  );
}

/** Pantalla mientras carga. Con `title` se ve el título de una vez; sin él, es una pantalla interior. */
export function PageSkeleton({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <Page
      head={
        <div aria-busy="true" className="flex flex-col gap-4">
          {title ? (
            <h1 className="flex min-h-11 items-center text-title">{title}</h1>
          ) : (
            <div className="flex min-h-11 items-center gap-3">
              <Bar className="size-11 rounded-full" />
              <Bar className="h-5 w-32" />
            </div>
          )}
          <FigureSkeleton />
        </div>
      }
    >
      {children ?? <RowsSkeleton />}
    </Page>
  );
}
