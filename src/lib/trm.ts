import "server-only";
import { unstable_cache } from "next/cache";
import { trmFor, trmFromXml, type TrmRow } from "./usd";

const HOUR = 3600;
const DAY = 24 * HOUR;
const TIMEOUT_MS = 7000;

/** Servicio de la Superintendencia Financiera, que publica la TRM. Hay una por día. Responde en menos de un segundo. */
async function fromSuperfinanciera(date: string): Promise<number> {
  const res = await fetch("https://www.superfinanciera.gov.co/SuperfinancieraWebServiceTRM/TCRMServicesWebService/TCRMServicesWebService", {
    method: "POST",
    headers: { "Content-Type": "text/xml; charset=utf-8", SOAPAction: '""' },
    body: `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:act="http://action.trm.services.generic.action.superfinanciera.nexura.sc.com.co/"><soapenv:Header/><soapenv:Body><act:queryTCRM><tcrmQueryAssociatedDate>${date}</tcrmQueryAssociatedDate></act:queryTCRM></soapenv:Body></soapenv:Envelope>`,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return valid(res.ok ? trmFromXml(await res.text()) : null);
}

/** La misma TRM en datos.gov.co. Es irregular: tarda de 1 a 9 segundos y a veces responde vacío o con error. */
async function fromDatosAbiertos(date: string): Promise<number> {
  const url = new URL("https://www.datos.gov.co/resource/32sa-8pi3.json");
  url.searchParams.set("$select", "valor,vigenciadesde");
  url.searchParams.set("$where", `vigenciadesde <= '${date}T00:00:00'`);
  url.searchParams.set("$order", "vigenciadesde DESC");
  url.searchParams.set("$limit", "1");
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  const rows: unknown = res.ok ? await res.json() : null;
  return valid(Array.isArray(rows) ? trmFor(rows as TrmRow[], date) : null);
}

function valid(rate: number | null): number {
  if (rate === null) throw new Error("rate unavailable");
  return rate;
}

/** Las dos fuentes a la vez: vale la primera que dé una tasa. Falla si ninguna lo hace, para no guardar un vacío en caché. */
function fetchTrm(date: string): Promise<number> {
  return Promise.any([fromSuperfinanciera(date), fromDatosAbiertos(date)]);
}

/** Tasa de mercado del día. Sólo respalda a la TRM para estimar la deuda de hoy; nunca se guarda en una compra. */
async function fetchMarket(): Promise<number> {
  const res = await fetch("https://open.er-api.com/v6/latest/USD", { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  const cop = res.ok ? ((await res.json()) as { rates?: { COP?: number } }).rates?.COP : null;
  return valid(typeof cop === "number" && cop > 0 ? cop : null);
}

// La de hoy puede publicarse con retraso: se revisa cada pocas horas. Las anteriores ya no cambian.
const recentTrm = unstable_cache(fetchTrm, ["trm-recent"], { revalidate: 6 * HOUR });
const pastTrm = unstable_cache(fetchTrm, ["trm-past"], { revalidate: 30 * DAY });
const marketRate = unstable_cache(fetchMarket, ["usd-market"], { revalidate: 6 * HOUR });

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

/** Pesos por dólar para estimar la deuda de hoy: la TRM o, si no responde, la tasa de mercado. */
export async function getTodayRate(today: string): Promise<number | null> {
  return (await getTrm(today)) ?? (await marketRate().catch(() => null));
}
