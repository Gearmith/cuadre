"use client";

import { createContext, use, useOptimistic, useTransition, type ComponentProps, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { getPathname, Link, useRouter } from "@/i18n/navigation";

export type LiveHref = { pathname: string; query: Record<string, string> };
type LiveNav = { target: LiveHref | null; go: (href: LiveHref) => void };

const LiveNavContext = createContext<LiveNav>({ target: null, go: () => {} });

/**
 * Cambios dentro de la misma pantalla (mes, filtros). Next no muestra `loading.tsx` cuando sólo cambian los
 * parámetros de la URL: sin esto, la pantalla queda quieta hasta que el servidor responde.
 * `target` es el destino pedido mientras llega; después vuelve a ser null.
 */
export function LiveNavProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [target, setTarget] = useOptimistic<LiveHref | null>(null);
  const go = (href: LiveHref) =>
    startTransition(() => {
      setTarget(href);
      router.push(href, { scroll: false });
    });
  return <LiveNavContext value={{ target, go }}>{children}</LiveNavContext>;
}

export function useLiveNav() {
  return use(LiveNavContext);
}

/**
 * Enlace a la misma pantalla con otros parámetros. Responde al toque y conserva el desplazamiento.
 * `local`: los datos ya están en la pantalla, así que sólo cambia la URL, sin pedir nada al servidor.
 */
export function LiveLink({ href, local = false, ...props }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: LiveHref; local?: boolean }) {
  const { go } = useLiveNav();
  const locale = useLocale();
  return (
    <Link
      {...props}
      href={href}
      scroll={false}
      onNavigate={(e) => {
        e.preventDefault();
        if (local) window.history.pushState(null, "", getPathname({ href, locale }));
        else go(href);
      }}
    />
  );
}

/** Contenido que depende de los parámetros: mientras llega el nuevo muestra `fallback`, nunca datos de otro mes. */
export function Live({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return useLiveNav().target ? fallback : children;
}
