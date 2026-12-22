import "server-only";
import { unstable_cache } from "next/cache";
import { trmFor, type TrmRow } from "./usd";

/** TRM oficial de la Superintendencia Financiera, publicada en datos.gov.co. Hay una por día. */
const SOURCE = "https://www.datos.gov.co/resource/32sa-8pi3.json";
const HOUR = 3600;
const DAY = 24 * HOUR;

/** Consulta la fuente. Falla si no llega una tasa: así una respuesta vacía, que a veces ocurre, nunca queda en caché. */
async function fetchTrm(date: string): Promise<number> {
  const url = new URL(SOURCE);
  url.searchParams.set("$select", "valor,vigenciadesde");
  url.searchParams.set("$where", `vigenciadesde <= '${date}T00:00:00'`);
  url.searchParams.set("$order", "vigenciadesde DESC");
  url.searchParams.set("$limit", "1");
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(2500) });
      const rows: unknown = res.ok ? await res.json() : null;
      const rate = Array.isArray(rows) ? trmFor(rows as TrmRow[], date) : null;
      if (rate !== null) return rate;
    } catch {
      // Sin conexión o sin respuesta a tiempo: se intenta una vez más.
    }
  }
  throw new Error("trm unavailable");
}

// La de hoy puede publicarse con retraso: se revisa cada pocas horas. Las anteriores ya no cambian.
const recentTrm = unstable_cache(fetchTrm, ["trm-recent"], { revalidate: 6 * HOUR });
const pastTrm = unstable_cache(fetchTrm, ["trm-past"], { revalidate: 30 * DAY });

/** Tasas ya consultadas. Cada movimiento guardado borra la caché de Next; ésta evita volver a consultar por eso. */
const known = new Map<string, { rate: number | null; until: number }>();

/** Pesos por dólar en una fecha, o null si no se pudo consultar. */
export async function getTrm(date: string): Promise<number | null> {
  const seen = known.get(date);
  if (seen && seen.until > Date.now()) return seen.rate;
  const recent = Date.now() - Date.parse(date) < 3 * DAY * 1000;
  const rate = await (recent ? recentTrm : pastTrm)(date).catch(() => null);
  if (known.size > 500) known.clear();
  // Si falla, sirve la última conocida de ese día y se reintenta en un minuto.
  const next = { rate: rate ?? seen?.rate ?? null, until: Date.now() + (rate === null ? 60_000 : 6 * HOUR * 1000) };
  known.set(date, next);
  return next.rate;
}
